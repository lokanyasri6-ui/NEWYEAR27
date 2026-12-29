import * as THREE from "three";
import { ZONE_ITEMS, isRealItem, shortLabel, type StoryItem, type ZoneId } from "../content/site";

export type WorldCallbacks = {
  onHover: (item: StoryItem | null, x: number, y: number) => void;
  onSelect: (item: StoryItem) => void;
  onReady: () => void;
};

const ZONE_Z: Record<ZoneId, number> = {
  memory: -30,
  achievements: -60,
  projects: -90,
  garden: -120,
  dreams: -150,
  finale: -182,
};

function makeLabel(text: string, color = "#ffe9b0"): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const fit = (str: string, start: number) => {
    let fs = start;
    g.font = `600 ${fs}px Georgia, serif`;
    while (g.measureText(str).width > 600 && fs > 16) {
      fs -= 2;
      g.font = `600 ${fs}px Georgia, serif`;
    }
  };
  const words = text.split(" ");
  let line1 = "";
  let line2 = "";
  for (const w of words) {
    if ((line1 + " " + w).trim().length <= 24) line1 = (line1 + " " + w).trim();
    else line2 = (line2 + " " + w).trim();
  }
  g.shadowColor = "rgba(0,0,0,0.85)";
  g.shadowBlur = 12;
  g.fillStyle = color;
  if (line2) {
    fit(line1, 48);
    g.fillText(line1, 320, 52);
    fit(line2, 48);
    g.fillText(line2, 320, 112);
  } else {
    fit(line1, 54);
    g.fillText(line1, 320, 80);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(4.4, 1.1, 1);
  return spr;
}

function glowSprite(color: number, size = 3): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const hex = "#" + color.toString(16).padStart(6, "0");
  grad.addColorStop(0, hex);
  grad.addColorStop(0.35, hex + "88");
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, fog: false }),
  );
  s.scale.set(size, size, 1);
  return s;
}


let _dotTex: THREE.CanvasTexture | null = null;
function dotTexture(): THREE.CanvasTexture {
  if (_dotTex) return _dotTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.85)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  _dotTex = new THREE.CanvasTexture(c);
  return _dotTex;
}

type Burst = { points: THREE.Points; vel: Float32Array; life: number; max: number };
type Lantern = { mesh: THREE.Group; vy: number; sway: number };

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private raf = 0;
  private clock = new THREE.Clock();
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-10, -10);
  private interactives: THREE.Mesh[] = [];
  private floaters: { obj: THREE.Object3D; baseY: number; speed: number; phase: number }[] = [];
  private bursts: Burst[] = [];
  private lanterns: Lantern[] = [];
  private cb: WorldCallbacks;
  private reduced: boolean;
  private camTarget = new THREE.Vector3(0, 3.2, 6);
  private lookTarget = new THREE.Vector3(0, 2.2, -14);
  private curLook = new THREE.Vector3(0, 2.2, -14);
  private zone: ZoneId = "memory";
  private celebrate = false;
  private celebrateTimer = 0;
  private disposed = false;
  private readyFired = false;
  private podiumGroup: THREE.Group | null = null;
  private dragging = false;
  private lastX = 0;
  private downPos = { x: 0, y: 0 };
  private sparkle: THREE.Points | null = null;
  private doorLeft: THREE.Group | null = null;
  private doorRight: THREE.Group | null = null;
  private doorsOpen = false;
  private doorT = 0;
  private pulseRing: THREE.Mesh | null = null;
  private focusPoint: THREE.Vector3 | null = null;
  private onResize = () => this.resize();
  private onPointerMove = (e: PointerEvent) => this.pointerMove(e);
  private onPointerDown = (e: PointerEvent) => {
    this.dragging = true;
    this.lastX = e.clientX;
    this.downPos = { x: e.clientX, y: e.clientY };
  };
  private onPointerUp = (e: PointerEvent) => {
    this.dragging = false;
    const moved = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
    if (moved < 8) this.pick(e.clientX, e.clientY, true);
  };

  constructor(canvas: HTMLCanvasElement, cb: WorldCallbacks, opts: { reducedMotion: boolean }) {
    this.cb = cb;
    this.reduced = opts.reducedMotion;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
    this.camera.position.copy(this.camTarget);

    this.scene.background = new THREE.Color(0x060b26);
    this.scene.fog = new THREE.FogExp2(0x0a1233, 0.016);

    this.buildLights();
    this.buildGroundAndStars();
    this.buildPath();
    this.buildGate();
    (Object.keys(ZONE_ITEMS) as Exclude<ZoneId, "finale">[]).forEach((z) => this.buildZone(z));
    this.buildFinale();

    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("resize", this.onResize);
    this.resize();
    this.setZone("memory", true);
    this.loop();
  }

  private buildLights() {
    this.scene.add(new THREE.AmbientLight(0x8fa3ff, 0.55));
    const moon = new THREE.DirectionalLight(0xbfd4ff, 1.1);
    moon.position.set(-18, 30, -20);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.left = -40;
    moon.shadow.camera.right = 40;
    moon.shadow.camera.top = 60;
    moon.shadow.camera.bottom = -220;
    this.scene.add(moon);
    const warm = new THREE.PointLight(0xffc46b, 60, 60, 1.6);
    warm.position.set(0, 7, 4);
    this.scene.add(warm);
  }

  private buildGroundAndStars() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 280),
      new THREE.MeshStandardMaterial({ color: 0x0b1638, roughness: 0.95, metalness: 0.05 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -95);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // stars
    const n = this.reduced ? 500 : 1600;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 220;
      pos[i * 3 + 1] = 14 + Math.random() * 70;
      pos[i * 3 + 2] = 20 - Math.random() * 240;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xfff3cf, size: 0.9, map: dotTexture(), alphaTest: 0.01, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    this.scene.add(stars);

    // drifting sparkles along the path
    const m = this.reduced ? 120 : 420;
    const sp = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) {
      sp[i * 3] = (Math.random() - 0.5) * 26;
      sp[i * 3 + 1] = 0.5 + Math.random() * 9;
      sp[i * 3 + 2] = 8 - Math.random() * 210;
    }
    const sgeo = new THREE.BufferGeometry();
    sgeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    this.sparkle = new THREE.Points(
      sgeo,
      new THREE.PointsMaterial({
        color: 0xffd98a,
        size: 0.3,
        map: dotTexture(),
        alphaTest: 0.01,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.scene.add(this.sparkle);
  }

  private buildPath() {
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 215),
      new THREE.MeshStandardMaterial({ color: 0x16255c, roughness: 0.8, emissive: 0x0a1440, emissiveIntensity: 0.6 }),
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.02, -95);
    path.receiveShadow = true;
    this.scene.add(path);

    // lantern poles along the path
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a2c12, roughness: 0.8 });
    for (let z = 4; z >= -200; z -= 12) {
      for (const x of [-4.2, 4.2]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.6, 8), poleMat);
        pole.position.set(x, 1.8, z);
        pole.castShadow = true;
        this.scene.add(pole);
        const lamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 14, 12),
          new THREE.MeshStandardMaterial({
            color: 0xffd27a,
            emissive: 0xffb84d,
            emissiveIntensity: 1.1,
            roughness: 0.4,
          }),
        );
        lamp.position.set(x, 3.85, z);
        this.scene.add(lamp);
        const halo = glowSprite(0xffc46b, 2.2);
        halo.position.copy(lamp.position);
        this.scene.add(halo);
      }
    }
  }

  private buildGate() {
    const g = new THREE.Group();
    // Entrance sits in front of the start camera (memory camera z=-11, looking toward -36).
    // Scaled to 0.85 and set back so the whole doorway frames the view on mobile too.
    // Visitors first see the closed doors, then they swing open on entry.
    g.position.set(0, 0, -26);
    g.scale.setScalar(0.85);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.85, roughness: 0.35, emissive: 0x442c00 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x2a3a7a, roughness: 0.7, metalness: 0.15, emissive: 0x0a1440, emissiveIntensity: 0.5 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x6b4a12, metalness: 0.9, roughness: 0.3, emissive: 0x553a00, emissiveIntensity: 0.9 });
    // stone pillars + glowing orbs
    for (const x of [-5.2, 5.2]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.6), stoneMat);
      base.position.set(x, 0.4, 2); base.castShadow = true; g.add(base);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 8, 12), stoneMat);
      pillar.position.set(x, 4.4, 2); pillar.castShadow = true; g.add(pillar);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 8, 20), goldMat);
      trim.rotation.x = Math.PI / 2; trim.position.set(x, 7.6, 2); g.add(trim);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 14), new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc94d, emissiveIntensity: 1.3 }));
      orb.position.set(x, 8.9, 2); g.add(orb);
      const halo = glowSprite(0xffd27a, 3.6); halo.position.copy(orb.position); g.add(halo);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb84d, emissiveIntensity: 1.2 }));
      lamp.scale.y = 1.3; lamp.position.set(x * 0.82, 4.6, 2.6); g.add(lamp);
      const lh = glowSprite(0xffc46b, 2.4); lh.position.copy(lamp.position); g.add(lh);
    }
    // top beam + label
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.7, 1.1), stoneMat);
    beam.position.set(0, 8.2, 2); beam.castShadow = true; g.add(beam);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.22, 10, 40, Math.PI), goldMat);
    arch.position.set(0, 8.2, 2); g.add(arch);
    const label = makeLabel("✦ 2027 ✦", "#ffe9b0");
    label.scale.set(5.4, 1.35, 1); label.position.set(0, 9.9, 2); g.add(label);
    // warm light behind the doors
    const behind = new THREE.PointLight(0xffc46b, 90, 45, 1.5);
    behind.position.set(0, 4.5, -4); g.add(behind);
    const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 7.5), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    glowPlane.position.set(0, 3.8, 1.2); g.add(glowPlane);
    // THE DOORS — two gold panels hinged at the pillars, swing open after entry
    const makeDoor = (side: 1 | -1) => {
      const hinge = new THREE.Group();
      hinge.position.set(side * 4.4, 0, 2);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 7.2, 0.28), doorMat);
      panel.position.set(-side * 2.2, 3.6, 0); panel.castShadow = true; hinge.add(panel);
      const panelInner = new THREE.Mesh(new THREE.BoxGeometry(3.7, 6.4, 0.1), new THREE.MeshStandardMaterial({ color: 0x3a2808, metalness: 0.7, roughness: 0.45, emissive: 0x332200, emissiveIntensity: 0.7 }));
      panelInner.position.set(-side * 2.2, 3.6, 0.2); hinge.add(panelInner);
      for (const hy of [2.1, 3.6, 5.1]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 0.36), goldMat);
        band.position.set(-side * 2.2, hy, 0); hinge.add(band);
      }
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), new THREE.MeshStandardMaterial({ color: 0xffe9a8, metalness: 1, roughness: 0.2, emissive: 0xffc94d, emissiveIntensity: 1.2 }));
      knob.position.set(-side * 3.9, 3.6, 0.35); hinge.add(knob);
      const kh = glowSprite(0xffd27a, 1.8); kh.position.copy(knob.position); hinge.add(kh);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc94d, emissiveIntensity: 1.4 }));
      star.position.set(-side * 2.2, 3.6, 0.45); hinge.add(star);
      g.add(hinge);
      return hinge;
    };
    this.doorLeft = makeDoor(-1);
    this.doorRight = makeDoor(1);
    this.scene.add(g);
  }

  openDoors() {
    if (!this.doorsOpen) this.doorsOpen = true;
  }

  private register(mesh: THREE.Mesh, item: StoryItem) {
    mesh.userData.item = item;
    this.interactives.push(mesh);
  }

  private addPulseRing(index: number, positions: THREE.Vector3[]) {
    if (index < 0 || !positions[index]) return;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.09, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9 }),
    );
    ring.position.copy(positions[index]);
    this.scene.add(ring);
    this.pulseRing = ring;
  }

  focusOn(item: StoryItem) {
    const mesh = this.interactives.find((m) => m.userData.item === item);
    const wp = (mesh?.userData.worldPos as THREE.Vector3 | undefined) ??
      (mesh ? mesh.getWorldPosition(new THREE.Vector3()) : null);
    if (!wp) return;
    this.focusPoint = wp.clone();
    this.camTarget.set(wp.x * 0.45, wp.y + 1.4, wp.z + 9);
    this.lookTarget.copy(wp);
  }

  private buildZone(zone: Exclude<ZoneId, "finale">) {
    const z = ZONE_Z[zone];
    const items = ZONE_ITEMS[zone];
    const group = new THREE.Group();
    group.position.z = z;

    // zone light
    const light = new THREE.PointLight(0xffd9a0, 70, 55, 1.7);
    light.position.set(0, 8, 0);
    group.add(light);

    // zone title label
    const titles: Record<string, string> = {
      memory: "Memory Lane",
      achievements: "Achievement Hall",
      projects: "Project Showcase",
      garden: "Resolutions Garden",
      dreams: "Dream Room",
    };
    const title = makeLabel(titles[zone].toUpperCase(), "#ffffff");
    title.scale.set(7.5, 1.9, 1);
    title.position.set(0, 8.8, -9);
    group.add(title);

    if (zone === "memory") {
      items.forEach((item, i) => {
        const real = isRealItem(item);
        const x = i % 2 === 0 ? -5.5 : 5.5;
        const y = 2.2 + (i % 3) * 1.5;
        const zz = -i * 6.4;
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 20, 16),
          new THREE.MeshStandardMaterial({
            color: item.color,
            emissive: item.color,
            emissiveIntensity: real ? 0.85 : 0.12,
            roughness: 0.25,
            transparent: true,
            opacity: real ? 0.95 : 0.35,
          }),
        );
        orb.position.set(x, y, zz);
        orb.castShadow = true;
        group.add(orb);
        if (real) this.register(orb, item);
        const halo = glowSprite(item.color, real ? 3 : 1.2);
        (halo.material as THREE.SpriteMaterial).opacity = real ? 0.55 : 0.12;
        halo.position.copy(orb.position);
        group.add(halo);
        const label = makeLabel(shortLabel(item), real ? "#ffe9b0" : "#8fa3d9");
        label.scale.set(5.2, 1.3, 1);
        label.position.set(x, y + 1.7, zz);
        group.add(label);
        orb.userData.worldPos = new THREE.Vector3(x, y, z + zz);
        this.floaters.push({ obj: orb, baseY: y, speed: 0.8, phase: i * 1.3 });
        this.floaters.push({ obj: halo, baseY: y, speed: 0.8, phase: i * 1.3 });
      });
      this.addPulseRing(items.findIndex(isRealItem), items.map((_, i) => new THREE.Vector3(i % 2 === 0 ? -5.5 : 5.5, 2.2 + (i % 3) * 1.5, z - i * 6.4)));
    }

    if (zone === "achievements") {
      items.forEach((item, i) => {
        const real = isRealItem(item);
        const x = (i - 1) * 7;
        const trophy = new THREE.Group();
        const gold = new THREE.MeshStandardMaterial({
          color: 0xffc94d,
          metalness: 0.9,
          roughness: 0.25,
          emissive: 0x664400,
          emissiveIntensity: real ? 0.7 : 0.08,
          transparent: !real,
          opacity: real ? 1 : 0.35,
        });
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.55, 1.7, 18), gold);
        cup.position.y = 3.1;
        cup.castShadow = true;
        trophy.add(cup);
        if (real) this.register(cup, item);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.9, 10), gold);
        stem.position.y = 1.85;
        trophy.add(stem);
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(1.7, 0.55, 1.7),
          new THREE.MeshStandardMaterial({ color: 0x1b2a5e, roughness: 0.5 }),
        );
        base.position.y = 1.15;
        base.castShadow = true;
        trophy.add(base);
        const pedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.8, 0.9, 18),
          new THREE.MeshStandardMaterial({ color: 0x24357a, roughness: 0.6 }),
        );
        pedestal.position.y = 0.45;
        pedestal.receiveShadow = true;
        trophy.add(pedestal);
        for (const s of [-1, 1]) {
          const handle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.11, 8, 18, Math.PI), gold);
          handle.position.set(s * 1.05, 3.25, 0);
          handle.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2;
          trophy.add(handle);
        }
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.5),
          new THREE.MeshStandardMaterial({ color: item.color, emissive: item.color, emissiveIntensity: real ? 1.2 : 0.1, transparent: !real, opacity: real ? 1 : 0.3 }),
        );
        star.position.y = 4.7;
        trophy.add(star);
        trophy.position.set(x, 0, -2);
        group.add(trophy);
        const halo = glowSprite(0xffd27a, 3.6);
        (halo.material as THREE.SpriteMaterial).opacity = real ? 0.55 : 0.1;
        halo.position.set(x, 3.4, -2);
        group.add(halo);
        cup.userData.worldPos = new THREE.Vector3(x, 3.1, z - 2);
        const label = makeLabel(shortLabel(item), real ? "#ffe9b0" : "#8fa3d9");
        label.scale.set(5.2, 1.3, 1);
        label.position.set(x, 6.1, -2);
        group.add(label);
        this.floaters.push({ obj: star, baseY: 4.7, speed: 1.2, phase: i });
      });
    }

    if (zone === "projects") {
      this.podiumGroup = new THREE.Group();
      items.forEach((item, i) => {
        const real = isRealItem(item);
        const x = (i - 1) * 7.5;
        const pod = new THREE.Group();
        const podium = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.9, 2.4, 6),
          new THREE.MeshStandardMaterial({
            color: 0x123a5c,
            roughness: 0.35,
            metalness: 0.4,
            transparent: true,
            opacity: real ? 0.82 : 0.3,
            emissive: item.color,
            emissiveIntensity: real ? 0.25 : 0.03,
          }),
        );
        podium.position.y = 1.2;
        podium.castShadow = true;
        pod.add(podium);
        if (real) this.register(podium, item);
        const artifact = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.15, 0),
          new THREE.MeshStandardMaterial({
            color: item.color,
            emissive: item.color,
            emissiveIntensity: real ? 1.1 : 0.08,
            roughness: 0.3,
            flatShading: true,
            transparent: true,
            opacity: real ? 0.92 : 0.28,
          }),
        );
        artifact.position.y = 3.9;
        artifact.castShadow = true;
        pod.add(artifact);
        if (real) this.register(artifact, item);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.9, 0.07, 8, 40),
          new THREE.MeshStandardMaterial({ color: item.color, emissive: item.color, emissiveIntensity: real ? 1.2 : 0.08, transparent: !real, opacity: real ? 1 : 0.25 }),
        );
        ring.rotation.x = Math.PI / 2.4;
        ring.position.y = 3.9;
        pod.add(ring);
        const halo = glowSprite(item.color, 4);
        (halo.material as THREE.SpriteMaterial).opacity = real ? 0.55 : 0.08;
        halo.position.set(0, 3.9, 0);
        pod.add(halo);
        pod.position.set(x, 0, -2);
        this.podiumGroup!.add(pod);
        artifact.userData.worldPos = new THREE.Vector3(x, 3.9, z - 2);
        const label = makeLabel(shortLabel(item), real ? "#bfe9ff" : "#8fa3d9");
        label.scale.set(5.2, 1.3, 1);
        label.position.set(x, 6.2, -2);
        group.add(label);
        this.floaters.push({ obj: artifact, baseY: 3.9, speed: 0.9, phase: i * 2 });
      });
      group.add(this.podiumGroup);
    }

    if (zone === "garden") {
      // glowing tree
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.9 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 5.5, 10), trunkMat);
      trunk.position.set(0, 2.75, -3);
      trunk.castShadow = true;
      group.add(trunk);
      const canopyMat = new THREE.MeshStandardMaterial({
        color: 0x1d4d33,
        roughness: 0.9,
        emissive: 0x0a2e1a,
        emissiveIntensity: 0.5,
        flatShading: true,
      });
      const canopyPositions: [number, number, number, number][] = [
        [0, 7.5, -3, 3.2],
        [-2.2, 6.2, -3, 2.1],
        [2.2, 6.2, -3, 2.1],
        [0, 6.4, -1.4, 2.0],
        [0, 6.4, -4.6, 2.0],
      ];
      canopyPositions.forEach(([x, y, zz, r]) => {
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), canopyMat);
        blob.position.set(x, y, zz);
        blob.castShadow = true;
        group.add(blob);
      });
      // NOTE: no personal resolutions are rendered here.
      // Each visitor's 2026 resolutions + 2027 becoming live ONLY in their
      // own browser (PersonalGarden, localStorage) — never in this shared scene.
    }

    if (zone === "dreams") {
      // floating constellation wishes connected by lines
      const pts: THREE.Vector3[] = [];
      items.forEach((item, i) => {
        const real = isRealItem(item);
        const angle = (i / items.length) * Math.PI * 2;
        const x = Math.cos(angle) * 6;
        const y = 4.5 + Math.sin(i * 2.1) * 1.8;
        const zz = -2 + Math.sin(angle) * 4;
        pts.push(new THREE.Vector3(x, y, zz));
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.85),
          new THREE.MeshStandardMaterial({ color: item.color, emissive: item.color, emissiveIntensity: real ? 1.2 : 0.08, roughness: 0.2, transparent: !real, opacity: real ? 1 : 0.28 }),
        );
        star.position.set(x, y, zz);
        star.castShadow = true;
        group.add(star);
        if (real) this.register(star, item);
        const halo = glowSprite(item.color, 3.2);
        (halo.material as THREE.SpriteMaterial).opacity = real ? 0.55 : 0.08;
        halo.position.copy(star.position);
        group.add(halo);
        star.userData.worldPos = new THREE.Vector3(x, y, z + zz);
        const label = makeLabel(shortLabel(item), real ? "#ffe9b0" : "#8fa3d9");
        label.scale.set(5.2, 1.3, 1);
        label.position.set(x, y + 1.8, zz);
        group.add(label);
        this.floaters.push({ obj: star, baseY: y, speed: 1.0, phase: i * 1.4 });
        this.floaters.push({ obj: halo, baseY: y, speed: 1.0, phase: i * 1.4 });
      });
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.55 }),
      );
      group.add(line);
      // a crescent moon
      const moon = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.55, 10, 30, Math.PI * 1.3),
        new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffd27a, emissiveIntensity: 1.4 }),
      );
      moon.position.set(-8, 9, -8);
      moon.rotation.z = 0.7;
      group.add(moon);
    }

    this.scene.add(group);
  }

  private buildFinale() {
    const z = ZONE_Z.finale;
    const group = new THREE.Group();
    group.position.z = z;
    const light = new THREE.PointLight(0xffc46b, 80, 70, 1.6);
    light.position.set(0, 9, 4);
    group.add(light);
    const title = makeLabel("HAPPY NEW YEAR 2027", "#ffe9b0");
    title.scale.set(11, 2.75, 1);
    title.position.set(0, 9.5, -9);
    group.add(title);
    // ring of lanterns
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const x = Math.cos(angle) * 10;
      const zz = Math.sin(angle) * 7;
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb84d, emissiveIntensity: 1.2 }),
      );
      lamp.scale.y = 1.25;
      lamp.position.set(x, 3.2, zz);
      group.add(lamp);
      const halo = glowSprite(0xffc46b, 2.6);
      halo.position.copy(lamp.position);
      group.add(halo);
      this.floaters.push({ obj: lamp, baseY: 3.2, speed: 0.6, phase: i });
      this.floaters.push({ obj: halo, baseY: 3.2, speed: 0.6, phase: i });
    }
    this.scene.add(group);
  }

  setZone(zone: ZoneId, instant = false) {
    this.zone = zone;
    const z = ZONE_Z[zone];
    // Memory Lane starts a little further back so the entrance doors frame the view
    this.camTarget.set(0, 3.6, zone === "memory" ? z + 18 : z + 13);
    this.lookTarget.set(0, 2.4, z - 6);
    if (instant || this.reduced) {
      this.camera.position.copy(this.camTarget);
      this.curLook.copy(this.lookTarget);
    }
    if (zone === "finale" && this.celebrate) this.celebrateTimer = 2.5;
  }

  setCelebration(on: boolean) {
    this.celebrate = on;
    if (on) this.celebrateTimer = 3;
  }

  launchFirework() {
    const z = ZONE_Z[this.zone];
    const origin = new THREE.Vector3(
      (Math.random() - 0.5) * 26,
      10 + Math.random() * 7,
      z - 14 - Math.random() * 16,
    );
    const colors = [0xffd27a, 0xff9d7a, 0x9fd8ff, 0xc3b2ff, 0x8affd1, 0xffffff];
    const color = new THREE.Color(colors[Math.floor(Math.random() * colors.length)]);
    const n = this.reduced ? 60 : 220;
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 3 + Math.random() * 6;
      vel[i * 3] = speed * Math.sin(phi) * Math.cos(theta);
      vel[i * 3 + 1] = speed * Math.cos(phi) * 0.85;
      vel[i * 3 + 2] = speed * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color,
        size: 0.5,
        map: dotTexture(),
        alphaTest: 0.01,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.scene.add(pts);
    this.bursts.push({ points: pts, vel, life: 0, max: 1.9 });
  }

  releaseLantern() {
    const z = ZONE_Z[this.zone];
    const group = new THREE.Group();
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb84d, emissiveIntensity: 1.1 }),
    );
    lamp.scale.y = 1.3;
    group.add(lamp);
    const halo = glowSprite(0xffc46b, 3);
    group.add(halo);
    group.position.set((Math.random() - 0.5) * 14, 1.2, z - 4 - Math.random() * 8);
    this.scene.add(group);
    this.lanterns.push({ mesh: group, vy: 0.9 + Math.random() * 0.6, sway: Math.random() * Math.PI * 2 });
  }

  private pointerMove(e: PointerEvent) {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    if (this.dragging && this.zone === "projects" && this.podiumGroup) {
      const dx = e.clientX - this.lastX;
      this.podiumGroup.rotation.y += dx * 0.008;
    }
    this.lastX = e.clientX;
    this.pick(e.clientX, e.clientY, false);
  }

  private pick(cx: number, cy: number, select: boolean) {
    const canvas = this.renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    this.pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactives, false);
    const item = (hits[0]?.object.userData.item as StoryItem | undefined) ?? null;
    canvas.style.cursor = item ? "pointer" : "grab";
    this.cb.onHover(item, cx, cy);
    if (select && item) this.cb.onSelect(item);
  }

  private resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Wider view on portrait phones so the entrance doorway fits the screen
    this.camera.fov = w < h ? 78 : 58;
    this.camera.updateProjectionMatrix();
  }

  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // camera glide
    const k = this.reduced ? 1 : 1 - Math.pow(0.0015, dt);
    this.camera.position.lerp(this.camTarget, k);
    this.curLook.lerp(this.lookTarget, k);
    this.camera.lookAt(this.curLook);

    // floaters
    if (!this.reduced) {
      for (const f of this.floaters) {
        f.obj.position.y = f.baseY + Math.sin(t * f.speed + f.phase) * 0.35;
      }
      if (this.sparkle) {
        this.sparkle.rotation.y = t * 0.012;
        (this.sparkle.material as THREE.PointsMaterial).opacity = 0.65 + Math.sin(t * 1.4) * 0.2;
      }
      if (this.pulseRing) {
        const s = 1 + Math.sin(t * 3) * 0.18;
        this.pulseRing.scale.setScalar(s);
        (this.pulseRing.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 3) * 0.35;
        this.pulseRing.lookAt(this.camera.position);
      }
    }

    // fireworks
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      const attr = b.points.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let j = 0; j < arr.length; j += 3) {
        b.vel[j + 1] -= 2.2 * dt;
        arr[j] += b.vel[j] * dt;
        arr[j + 1] += b.vel[j + 1] * dt;
        arr[j + 2] += b.vel[j + 2] * dt;
      }
      attr.needsUpdate = true;
      (b.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - b.life / b.max);
      if (b.life >= b.max) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        (b.points.material as THREE.Material).dispose();
        this.bursts.splice(i, 1);
      }
    }

    // released lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.mesh.position.y += l.vy * dt;
      l.mesh.position.x += Math.sin(t * 0.8 + l.sway) * dt * 0.5;
      if (l.mesh.position.y > 26) {
        this.scene.remove(l.mesh);
        this.lanterns.splice(i, 1);
      }
    }

    // entrance doors swing open after the visitor enters
    if (this.doorsOpen && this.doorT < 1) {
      this.doorT = Math.min(1, this.doorT + dt * 0.45);
      const ease = 1 - Math.pow(1 - this.doorT, 3);
      const angle = ease * (Math.PI * 0.62);
      if (this.doorLeft) this.doorLeft.rotation.y = -angle;
      if (this.doorRight) this.doorRight.rotation.y = angle;
    }

    // celebration mode auto fireworks
    if (this.celebrate && this.zone === "finale") {
      this.celebrateTimer -= dt;
      if (this.celebrateTimer <= 0) {
        this.launchFirework();
        this.celebrateTimer = 0.7 + Math.random() * 1.1;
      }
    }

    this.renderer.render(this.scene, this.camera);
    if (!this.readyFired) {
      this.readyFired = true;
      this.cb.onReady();
    }
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.renderer.dispose();
  }
}
