export type WallItem = {
  id: string;
  text: string;
  category: string;
  color: string;
  icon: string;
};

export type WallpaperStyle = "minimal" | "starry" | "lanterns";
export type WallpaperDevice = "phone" | "desktop";

const ICONS: Record<string, string> = {
  star: "★",
  lantern: "🏮",
  heart: "♥",
  leaf: "❧",
  book: "✎",
  sun: "☀",
  moon: "☾",
  spark: "✦",
};

export function iconGlyph(icon: string): string {
  return ICONS[icon] ?? "★";
}

function wrapText(g: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawBackground(g: CanvasRenderingContext2D, w: number, h: number, style: WallpaperStyle) {
  if (style === "minimal") {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#0a1330");
    grad.addColorStop(1, "#12245e");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    return;
  }
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#050a24");
  grad.addColorStop(0.6, "#0b1742");
  grad.addColorStop(1, "#16296b");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  // stars
  const seedStars = style === "starry" ? 340 : 220;
  for (let i = 0; i < seedStars; i++) {
    const x = (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1 * w;
    const y = (Math.sin(i * 311.7) * 12543.123 % 1 + 1) % 1 * h;
    const r = 1 + ((i * 7) % 3);
    g.globalAlpha = 0.35 + ((i * 13) % 10) / 16;
    g.fillStyle = i % 5 === 0 ? "#ffd98a" : "#ffffff";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  if (style === "lanterns") {
    // glowing lanterns along the top and bottom edges
    const drawLantern = (x: number, y: number, s: number) => {
      const glow = g.createRadialGradient(x, y, 0, x, y, s * 3.2);
      glow.addColorStop(0, "rgba(255,196,107,0.55)");
      glow.addColorStop(1, "rgba(255,196,107,0)");
      g.fillStyle = glow;
      g.beginPath();
      g.arc(x, y, s * 3.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffb84d";
      g.beginPath();
      g.ellipse(x, y, s * 0.8, s * 1.05, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#8a5a12";
      g.fillRect(x - s * 0.45, y - s * 1.25, s * 0.9, s * 0.22);
      g.fillRect(x - s * 0.45, y + s * 1.03, s * 0.9, s * 0.22);
    };
    const n = Math.max(5, Math.floor(w / 260));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * w;
      drawLantern(x, h * 0.055 + (i % 2) * 18, 26);
      drawLantern(x, h * 0.955 - (i % 2) * 18, 26);
    }
  }
}

export async function renderWallpaper(opts: {
  items: WallItem[];
  name: string;
  motto: string;
  style: WallpaperStyle;
  device: WallpaperDevice;
}): Promise<Blob> {
  const { items, name, motto, style, device } = opts;
  const W = device === "phone" ? 1170 : 1920;
  const H = device === "phone" ? 2532 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  await document.fonts.ready;

  drawBackground(g, W, H, style);

  const isPhone = device === "phone";
  // On phone, keep the top ~28% clear for the lock-screen clock.
  const topSafe = isPhone ? H * 0.3 : H * 0.09;
  const padX = W * (isPhone ? 0.09 : 0.07);
  const contentW = W - padX * 2;

  g.textAlign = "center";
  // Name + year
  g.fillStyle = "#ffe9b0";
  const nameSize = Math.round(W * (isPhone ? 0.072 : 0.045));
  g.font = `700 ${nameSize}px Georgia, 'Playfair Display', serif`;
  g.shadowColor = "rgba(255,196,107,0.65)";
  g.shadowBlur = 28;
  g.fillText(name ? `${name}'s 2027` : "2027", W / 2, topSafe + nameSize);
  g.shadowBlur = 0;

  let y = topSafe + nameSize * 1.9;
  if (motto.trim()) {
    g.font = `italic ${Math.round(W * 0.03)}px Georgia, serif`;
    g.fillStyle = "#cfe0ff";
    const mottoLines = wrapText(g, motto.trim(), contentW * 0.9);
    for (const line of mottoLines) {
      g.fillText(line, W / 2, y);
      y += W * 0.042;
    }
    y += W * 0.018;
  }

  // divider
  g.strokeStyle = "rgba(255,217,138,0.7)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(padX + 40, y);
  g.lineTo(W - padX - 40, y);
  g.stroke();
  y += isPhone ? 90 : 60;

  const cols = isPhone ? 1 : 2;
  const gap = W * 0.035;
  const cardW = (contentW - gap * (cols - 1)) / cols;
  const fontSize = Math.round(W * (isPhone ? 0.038 : 0.027));
  const lineH = fontSize * 1.35;
  const iconSize = Math.round(W * 0.042);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    g.font = `600 ${fontSize}px Georgia, serif`;
    const lines = wrapText(g, item.text, cardW - 150);
    const cardH = Math.max(120, lines.length * lineH + 76);
    const x = padX + col * (cardW + gap);
    const cy = y + row * (cardH + 34);
    if (cy + cardH > H - (isPhone ? 130 : 70)) break;

    roundRect(g, x, cy, cardW, cardH, 26);
    g.fillStyle = "rgba(255,255,255,0.08)";
    g.fill();
    g.strokeStyle = item.color;
    g.lineWidth = 4;
    g.stroke();

    g.textAlign = "left";
    g.fillStyle = item.color;
    g.font = `${iconSize}px serif`;
    g.fillText(iconGlyph(item.icon), x + 34, cy + cardH / 2 + iconSize * 0.35);

    g.fillStyle = "#ffffff";
    g.font = `600 ${fontSize}px Georgia, serif`;
    lines.forEach((line, li) => {
      g.fillText(line, x + 110, cy + 52 + li * lineH);
    });

    // category chip
    g.font = `500 ${Math.round(fontSize * 0.55)}px sans-serif`;
    const cat = item.category.toUpperCase();
    const tw = g.measureText(cat).width;
    roundRect(g, x + 110, cy + cardH - 52, tw + 36, 36, 18);
    g.fillStyle = "rgba(255,217,138,0.18)";
    g.fill();
    g.fillStyle = "#ffd98a";
    g.fillText(cat, x + 128, cy + cardH - 27);
    g.textAlign = "center";
  }

  // footer
  g.fillStyle = "rgba(207,224,255,0.75)";
  g.font = `${Math.round(W * 0.024)}px sans-serif`;
  g.fillText("✦  2027  ✦", W / 2, H - (isPhone ? 64 : 44));

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not render wallpaper"))), "image/png");
  });
}
