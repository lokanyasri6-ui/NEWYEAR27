import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OWNER, ZONES, ZONE_ITEMS, ZONE_SHORT, ZONE_COLORS, isPlaceholderText, isRealItem, type StoryItem, type ZoneId } from "../content/site";
import Wall from "../components/Wall";
import PersonalGarden from "../components/PersonalGarden";
import { World } from "../three/world";
import { playClick, playFirework, setMuted as setAudioMuted, startAmbience } from "../three/sound";

const TARGET = new Date("2027-01-01T00:00:00");

const OPENED_KEY = "ny2027-opened";
const TURN_KEY = (name: string, id: string) => `ny2027-yourturn:${name.trim().toLowerCase()}:${id}`;

function loadOpened(): string[] {
  try {
    const raw = localStorage.getItem(OPENED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const ZONE_PROMPT: Record<string, string> = {
  memory: "What was your favourite memory of 2026?",
  achievements: "What are you proud of achieving in 2026?",
  projects: "What is a project you made or helped in 2026?",
  garden: "What is one resolution you set for 2026?",
  dreams: "What is one dream you are reaching for in 2027?",
};

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function useCountdown() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, TARGET.getTime() - now.getTime());
  const totalSec = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    passed: now >= TARGET,
  };
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        new URLSearchParams(window.location.search).has("reducedMotion")),
    [],
  );
  const [webglOk, setWebglOk] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [nameInput, setNameInput] = useState("");
  const [visitorName, setVisitorName] = useState<string | null>(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("name");
    return fromUrl?.trim() ? fromUrl.trim() : null;
  });
  const [zone, setZone] = useState<ZoneId>("memory");
  const [hover, setHover] = useState<{ item: StoryItem; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<StoryItem | null>(null);
  const [opened, setOpened] = useState<string[]>(() => loadOpened());
  const [flipped, setFlipped] = useState(false);
  const [turnDraft, setTurnDraft] = useState("");
  const [turnSaved, setTurnSaved] = useState("");
  const [muted, setMutedState] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(reduced);
  const [showWall, setShowWall] = useState(false);
  const [showGarden, setShowGarden] = useState(false);
  const [copied, setCopied] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const countdown = useCountdown();
  const zoneIndex = ZONES.findIndex((z) => z.id === zone);
  const openStoryRef = useRef<(item: StoryItem) => void>(() => {});

  // Loading progress (scene builds fast; this is a graceful boot sequence)
  useEffect(() => {
    const id = window.setInterval(() => {
      setLoadProgress((p) => {
        const next = p + Math.random() * 22;
        if (next >= 100) {
          window.clearInterval(id);
          return 100;
        }
        return next;
      });
    }, 140);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (loadProgress >= 100 && webglOk !== null) {
      const t = window.setTimeout(() => setLoading(false), 250);
      return () => window.clearTimeout(t);
    }
  }, [loadProgress, webglOk]);

  // Create the 3D world (or fall back to 2D)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Probe on a throwaway canvas so we don't consume this canvas's context.
    let probe: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      const test = document.createElement("canvas");
      probe = test.getContext("webgl2") || test.getContext("webgl");
    } catch {
      probe = null;
    }
    if (!probe) {
      setWebglOk(false);
      return;
    }
    const world = new World(
      canvas,
      {
        onHover: (item, x, y) => setHover(item ? { item, x, y } : null),
        onSelect: (item) => {
          openStoryRef.current(item);
        },
        onReady: () => setWebglOk(true),
      },
      { reducedMotion: reduceMotion },
    );
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  // Keep the rebuilt world on the current zone.
  useEffect(() => {
    worldRef.current?.setZone(zone, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion, webglOk]);

  useEffect(() => {
    if (countdown.passed && !celebrated) {
      setCelebrated(true);
      worldRef.current?.setCelebration(true);
    }
  }, [countdown.passed, celebrated]);

  const goToZone = useCallback(
    (z: ZoneId) => {
      setZone(z);
      setSelected(null);
      playClick();
      worldRef.current?.setZone(z);
      if (z === "finale" && countdown.passed) worldRef.current?.setCelebration(true);
    },
    [countdown.passed],
  );

  const zoneItems: StoryItem[] = zone === "finale" ? [] : (ZONE_ITEMS[zone as Exclude<ZoneId, "finale">] ?? []).filter(isRealItem);
  const zoneOpenedCount = zoneItems.filter((it) => opened.includes(it.id)).length;
  const selectedIndex = selected ? zoneItems.findIndex((it) => it.id === selected.id) : -1;

  const openStory = useCallback(
    (item: StoryItem) => {
      if (!isRealItem(item)) return;
      setSelected(item);
      setFlipped(false);
      worldRef.current?.focusOn(item);
      playClick();
      const name = visitorName ?? "Friend";
      const saved = localStorage.getItem(TURN_KEY(name, item.id)) ?? "";
      setTurnSaved(saved);
      setTurnDraft(saved);
      setOpened((prev) => {
        if (prev.includes(item.id)) return prev;
        const next = [...prev, item.id];
        try {
          localStorage.setItem(OPENED_KEY, JSON.stringify(next));
        } catch {
          /* storage unavailable */
        }
        const items = zone === "finale" ? [] : (ZONE_ITEMS[zone as Exclude<ZoneId, "finale">] ?? []).filter(isRealItem);
        const doneCount = items.filter((it) => next.includes(it.id)).length;
        if (items.length > 0 && doneCount >= items.length) {
          window.setTimeout(() => {
            worldRef.current?.launchFirework();
            playFirework();
          }, 350);
        }
        return next;
      });
    },
    [visitorName, zone],
  );

  const stepStory = (dir: 1 | -1) => {
    if (selectedIndex < 0 || !zoneItems.length) return;
    const next = zoneItems[(selectedIndex + dir + zoneItems.length) % zoneItems.length];
    openStory(next);
  };

  const saveTurn = () => {
    if (!selected || !visitorName) return;
    const value = turnDraft.trim();
    try {
      localStorage.setItem(TURN_KEY(visitorName, selected.id), value);
    } catch {
      /* storage unavailable */
    }
    setTurnSaved(value);
    playClick();
  };
  openStoryRef.current = openStory;

  const enter = (e?: React.FormEvent) => {
    e?.preventDefault();
    const n = nameInput.trim() || "Friend";
    setVisitorName(n);
    playClick();
    startAmbience();
    worldRef.current?.openDoors();
  };

  // Visitors arriving with ?name= skip the gate — open the doors for them too
  useEffect(() => {
    if (visitorName) {
      const t = window.setTimeout(() => worldRef.current?.openDoors(), 600);
      return () => window.clearTimeout(t);
    }
  }, [visitorName]);

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      /* clipboard unavailable — link is already in the address bar */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const toggleMute = () => {
    setMutedState((m) => {
      setAudioMuted(!m);
      return !m;
    });
  };

  const launch = () => {
    worldRef.current?.launchFirework();
    playFirework();
  };

  const release = () => {
    worldRef.current?.releaseLantern();
    playClick();
  };

  const celebrateNow = () => {
    worldRef.current?.setCelebration(true);
    launch();
  };

  const nextZone = ZONES[zoneIndex + 1];

  return (
    <div className="app">
      {/* ── Loading screen ─────────────────────────────────────────── */}
      {loading && (
        <div className="loader" role="status" aria-label="Loading your New Year world">
          <p className="loader-title">Lighting the lanterns…</p>
          <div className="loader-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, loadProgress)}%` }} />
          </div>
          <p className="loader-pct">{Math.min(100, Math.round(loadProgress))}%</p>
        </div>
      )}

      {/* ── 3D canvas / 2D fallback ────────────────────────────────── */}
      {webglOk === false ? (
        <div className="fallback-sky" aria-hidden="true">
          <div className="fallback-stars" />
        </div>
      ) : (
        <canvas ref={canvasRef} className="scene-canvas" aria-label="A 3D New Year world with lanterns, stars and glowing memories" />
      )}

      {/* ── Welcome gate ───────────────────────────────────────────── */}
      {!loading && !visitorName && (
        <div className="gate">
          <form className="gate-card" onSubmit={enter}>
            <p className="gate-eyebrow">✦ A New Year world awaits ✦</p>
            <label htmlFor="visitor-name">What's your name?</label>
            <input
              id="visitor-name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Your name"
              maxLength={40}
              autoFocus
              autoComplete="name"
            />
            <button type="submit" className="gold-btn gate-enter">
              Enter
            </button>
            <p className="gate-note">Tip: open this page with ?name=YourName to skip this step.</p>
          </form>
        </div>
      )}

      {/* ── In-world UI ────────────────────────────────────────────── */}
      {!loading && visitorName && (
        <>
          <header className="hud-top">
            <div className="hud-brand">
              <span className="hud-logo" aria-hidden="true">
                ✦
              </span>
              <span>2027</span>
            </div>
            <div className="hud-actions">
              <button className="ghost-btn" onClick={toggleMute} aria-pressed={muted}>
                {muted ? "🔇 Muted" : "🔊 Sound"}
              </button>
              <button
                className="ghost-btn"
                onClick={() => setReduceMotion((r) => !r)}
                aria-pressed={reduceMotion}
              >
                {reduceMotion ? "Motion: Reduced" : "Motion"}
              </button>
              <button className="ghost-btn" onClick={() => goToZone("finale")}>
                Skip to Finale ★
              </button>
            </div>
          </header>

          {zone !== "finale" && (
          <div className="hud-welcome" aria-live="polite">
            <h1>
              Welcome, {visitorName}. <span className="hud-welcome-sub">Let's step into 2027.</span>
            </h1>
          </div>

          )}

          {/* Countdown — hidden in the finale so the sky stays clear */}
          {zone !== "finale" && (
          <section className="countdown" aria-label="Countdown to January 1, 2027">
            {countdown.passed ? (
              <p className="countdown-done">🎉 Happy New Year 2027 — we're celebrating!</p>
            ) : (
              <>
                <p className="countdown-title">Counting down to January 1, 2027</p>
                <div className="countdown-grid">
                  {[
                    [countdown.days, "days"],
                    [countdown.hours, "hours"],
                    [countdown.minutes, "minutes"],
                    [countdown.seconds, "seconds"],
                  ].map(([v, label]) => (
                    <div className="count-cell" key={label as string}>
                      <strong>{pad(v as number)}</strong>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
          )}

          {/* Journey controls */}
          <nav className="journey" aria-label="Journey zones">
            <div className="journey-progress" role="progressbar" aria-valuenow={zoneIndex + 1} aria-valuemax={ZONES.length} aria-label={`Zone ${zoneIndex + 1} of ${ZONES.length}`}>
              {ZONES.map((z, i) => (
                <button
                  key={z.id}
                  className={`journey-stop ${z.id === zone ? "current" : ""} ${i <= zoneIndex ? "on" : ""}`}
                  style={{ ["--zone-color" as string]: ZONE_COLORS[z.id] }}
                  onClick={() => goToZone(z.id)}
                  aria-current={z.id === zone ? "step" : undefined}
                  aria-label={`${z.title} — ${z.subtitle}`}
                >
                  <span className="journey-dot-num">{i + 1}</span>
                  <span className="journey-dot-label">{ZONE_SHORT[z.id]}</span>
                </button>
              ))}
            </div>
            <div className="journey-meta">
              <p className={`journey-title journey-title--${zone}`}>
                {zone === "garden" ? "My Resolutions Garden" : ZONES[zoneIndex].title}
                <span> — {zone === "garden" ? "Yours, and yours alone" : ZONES[zoneIndex].subtitle}</span>
              </p>
              {zoneItems.length > 0 && (
                <p className="progress-badge" aria-live="polite">
                  {zone === "memory"
                    ? `${zoneOpenedCount} of ${zoneItems.length} memories opened`
                    : `${zoneOpenedCount} of ${zoneItems.length} opened`}
                  {zoneOpenedCount >= zoneItems.length ? " 🎆" : ""}
                </p>
              )}
              <p className="journey-hint">
                {zone === "projects"
                  ? zoneItems.length
                    ? "👆 Drag to rotate · tap a glowing object to read its story"
                    : "Drag to rotate the podiums"
                  : zone === "garden"
                    ? "Your private garden — only you can see what you write here"
                    : zone === "finale"
                      ? "Tap the buttons below to light up the sky"
                      : zoneItems.length
                        ? "👆 Tap a glowing orb to read its story"
                        : "Stories are on the way — coming soon"}
              </p>
            </div>
            {zone === "garden" && (
              <div className="garden-open">
                <button className="gold-btn" onClick={() => setShowGarden(true)}>
                  Open My Private Garden
                </button>
                <p className="garden-open-note">
                  Your 2026 resolutions + what you want to become in 2027. Private to this device —
                  nobody else, not even the person who shared this link, can see them.
                </p>
              </div>
            )}

            {zone === "finale" && (
              <div className="finale-inside">
                <div className="finale-row">
                  <button className="gold-btn finale-btn" onClick={launch}>🎆 Launch Firework</button>
                  <button className="gold-btn finale-btn" onClick={release}>🏮 Release Lantern</button>
                  <button className="ghost-btn finale-btn" onClick={celebrateNow}>🎉 Celebrate!</button>
                </div>
                {!isPlaceholderText(OWNER.finalMessage) && <p className="finale-message">{OWNER.finalMessage}</p>}
              </div>
            )}

            <div className="journey-actions">
              {zoneIndex === 0 && (
                <button className="gold-btn" onClick={() => goToZone("memory")}>
                  Begin the Journey
                </button>
              )}
              <button className="ghost-btn" onClick={() => setShowGarden(true)}>
                🌿 My Private Garden
              </button>
              <button className="ghost-btn" onClick={() => void copyShareLink()} aria-live="polite">
                {copied ? "✓ Link copied!" : "🔗 Share this site"}
              </button>
              {nextZone ? (
                <button className="gold-btn" onClick={() => goToZone(nextZone.id)}>
                  Next: {nextZone.title}
                </button>
              ) : (
                <button className="gold-btn wall-btn-glow" onClick={() => setShowWall(true)}>
                  ✦ Your 2027 Wall ✦
                </button>
              )}
            </div>
          </nav>

          {/* Finale buttons now live inside the journey panel below — no overlap */}

          {/* Hover teaser */}
          {hover && !selected && (
            <div className="teaser" style={{ left: hover.x + 16, top: hover.y + 16 }} role="status">
              <strong>{hover.item.label}</strong>
              <p>{hover.item.teaser}</p>
              <span className="teaser-cta">Click to open</span>
            </div>
          )}

          {/* Story bottom sheet (mobile-first) with Your-turn flip */}
          {selected && (
            <aside className={`story-sheet zone-${zone}`} role="dialog" aria-modal="false" aria-label={selected.label}>
              <div className="story-grab" aria-hidden="true" />
              <button className="story-close" onClick={() => setSelected(null)} aria-label="Close story">
                ✕
              </button>
              {!flipped ? (
                <>
                  <p className="story-zone">{ZONES[zoneIndex].title}</p>
                  <h2>{selected.label}</h2>
                  {selected.meta && !isPlaceholderText(selected.meta) && <p className="story-meta">{selected.meta}</p>}
                  <p className="story-teaser">{selected.teaser}</p>
                  <p className="story-body">{selected.story}</p>
                  {selected.link && selected.link.startsWith("http") && (
                    <a className="gold-btn story-link" href={selected.link} target="_blank" rel="noreferrer">
                      View Project
                    </a>
                  )}
                  <div className="story-actions">
                    <button className="ghost-btn" onClick={() => stepStory(-1)} disabled={zoneItems.length < 2} aria-label="Previous story">← Previous</button>
                    <button className="gold-btn" onClick={() => setFlipped(true)}>Flip: Your turn</button>
                    <button className="ghost-btn" onClick={() => stepStory(1)} disabled={zoneItems.length < 2} aria-label="Next story">Next →</button>
                  </div>
                  <p className="story-count">{selectedIndex + 1} of {zoneItems.length}</p>
                </>
              ) : (
                <>
                  <p className="story-zone">Your turn</p>
                  <h2>{ZONE_PROMPT[zone] ?? "What is your story?"}</h2>
                  <label className="turn-label" htmlFor="your-turn-input">Your answer</label>
                  <textarea
                    id="your-turn-input"
                    className="turn-input"
                    value={turnDraft}
                    onChange={(e) => setTurnDraft(e.target.value)}
                    placeholder="Write yours here…"
                    rows={4}
                    maxLength={280}
                  />
                  <p className="turn-note">🔒 Private, stays on your device.</p>
                  <div className="story-actions">
                    <button className="ghost-btn" onClick={() => setFlipped(false)}>← Back to story</button>
                    <button className="gold-btn" onClick={saveTurn}>Save my answer</button>
                  </div>
                  {turnSaved && <p className="turn-saved">“{turnSaved}” — saved on this device. It will show here next time you open this orb.</p>}
                </>
              )}
            </aside>
          )}

          {/* 2D fallback content (same content, no WebGL) */}
          {webglOk === false && (
            <div className="fallback-list">
              {ZONES.filter((z) => z.id !== "finale").map((z) => (
                <section key={z.id} className="fallback-zone">
                  <h3>
                    {z.title} <span>— {z.subtitle}</span>
                  </h3>
                  <FallbackItems zone={z.id} onSelect={setSelected} />
                </section>
              ))}
            </div>
          )}

          <footer className="hud-credit">
            {!isPlaceholderText(OWNER.name) && (
              <>
                Made with love by{" "}
                {OWNER.link.startsWith("http") ? (
                  <a href={OWNER.link} target="_blank" rel="noreferrer">
                    {OWNER.name}
                  </a>
                ) : (
                  <span>{OWNER.name}</span>
                )}
              </>
            )}
          </footer>
        </>
      )}

      {showWall && visitorName && <Wall visitorName={visitorName} onClose={() => setShowWall(false)} />}
      {showGarden && visitorName && <PersonalGarden visitorName={visitorName} onClose={() => setShowGarden(false)} />}
    </div>
  );
}

function FallbackItems({ zone, onSelect }: { zone: ZoneId; onSelect: (i: StoryItem) => void }) {
  const items = useMemo(() => {
    // lazy require-like access via static import map below
    return (FALLBACK_MAP[zone] ?? []).filter(isRealItem);
  }, [zone]);
  if (!items.length) return <p className="fallback-soon">Coming soon</p>;
  return (
    <ul className="fallback-items">
      {items.map((it) => (
        <li key={it.id}>
          <button className="fallback-item" onClick={() => onSelect(it)}>
            <strong>{it.label}</strong>
            <span>{it.teaser}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const FALLBACK_MAP: Partial<Record<ZoneId, StoryItem[]>> = ZONE_ITEMS;
