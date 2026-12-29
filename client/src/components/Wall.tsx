import { useEffect, useRef, useState } from "react";
import { STARTER_IDEAS } from "../content/site";
import {
  iconGlyph,
  renderWallpaper,
  type WallpaperDevice,
  type WallpaperStyle,
  type WallItem,
} from "../three/wallpaper";

const CATEGORIES = ["Health", "Learning", "Family", "Work", "Money", "Joy", "Mind"];
const COLORS = ["#ffd27a", "#ff9d7a", "#9fd8ff", "#c3b2ff", "#8affd1", "#ffb3c7", "#ffffff"];
const ICONS = ["star", "lantern", "heart", "leaf", "book", "sun", "moon", "spark"];
const wallKey = (name: string) => `ny2027-wall:${name.trim().toLowerCase()}`;
const mottoKey = (name: string) => `ny2027-motto:${name.trim().toLowerCase()}`;

function load(name: string): WallItem[] {
  try {
    const raw = localStorage.getItem(wallKey(name));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WallItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function Wall({ visitorName, onClose }: { visitorName: string; onClose: () => void }) {
  const [items, setItems] = useState<WallItem[]>(() => load(visitorName));
  const [text, setText] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [icon, setIcon] = useState(ICONS[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [motto, setMotto] = useState(() => localStorage.getItem(mottoKey(visitorName)) ?? "");
  const [style, setStyle] = useState<WallpaperStyle>("starry");
  const [device, setDevice] = useState<WallpaperDevice>("phone");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(wallKey(visitorName), JSON.stringify(items));
    } catch {
      /* storage unavailable */
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(mottoKey(visitorName), motto);
    } catch {
      /* ignore */
    }
  }, [motto]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const showToast = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2600);
  };

  const addItem = (t: string) => {
    const value = t.trim();
    if (!value) return;
    if (items.length >= 7) {
      showToast("Your wall holds up to 7 resolutions — remove one to add another.");
      return;
    }
    if (editingId) {
      setItems(items.map((it) => (it.id === editingId ? { ...it, text: value, category, color, icon } : it)));
      setEditingId(null);
      showToast("Resolution updated.");
    } else {
      setItems([...items, { id: Math.random().toString(36).slice(2), text: value, category, color, icon }]);
      showToast("Pinned to your wall ✦");
    }
    setText("");
  };

  const startEdit = (it: WallItem) => {
    setEditingId(it.id);
    setText(it.text);
    setCategory(it.category);
    setColor(it.color);
    setIcon(it.icon);
  };

  const onCardPointerDown = (e: React.PointerEvent, id: string) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const board = boardRef.current;
    if (!board) return;
    const boardRect = board.getBoundingClientRect();
    dragRef.current = { id, dx: e.clientX - boardRect.left, dy: e.clientY - boardRect.top };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onCardPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !boardRef.current) return;
    const boardRect = boardRef.current.getBoundingClientRect();
    const el = boardRef.current.querySelector<HTMLElement>(`[data-card="${dragRef.current.id}"]`);
    if (!el) return;
    const x = e.clientX - boardRect.left - dragRef.current.dx + 16;
    const y = e.clientY - boardRect.top - dragRef.current.dy + 16;
    el.style.left = `${Math.max(0, Math.min(x, boardRect.width - el.offsetWidth))}px`;
    el.style.top = `${Math.max(0, Math.min(y, boardRect.height - el.offsetHeight))}px`;
  };

  const generate = async () => {
    if (!items.length) {
      showToast("Add at least one resolution first.");
      return;
    }
    const blob = await renderWallpaper({ items, name: visitorName, motto, style, device });
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
    return blob;
  };

  const download = async () => {
    const blob = (await generate()) ?? undefined;
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `my-2027-wall-${device}.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("Wallpaper downloaded. Set it as your lock screen!");
  };

  const share = async () => {
    const blob = await generate();
    if (!blob) return;
    const file = new File([blob], "my-2027-wall.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "My 2027 Wall", text: "My resolutions for 2027 ✦" });
        return;
      } catch {
        /* user cancelled */
      }
    }
    await download();
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied — share it with friends!");
    } catch {
      showToast("Copy this page's address from your browser bar.");
    }
  };

  return (
    <div className="wall-overlay" role="dialog" aria-modal="true" aria-label="Your 2027 Wall">
      <div className="wall-panel">
        <div className="wall-head">
          <div>
            <h2>Your 2027 Wall</h2>
            <p className="wall-sub">Your wall is private and stays on your device.</p>
          </div>
          <button className="ghost-btn" onClick={onClose} aria-label="Close your wall">
            ✕ Close
          </button>
        </div>

        <div className="wall-board" ref={boardRef} onPointerMove={onCardPointerMove}>
          {items.length === 0 && (
            <p className="wall-empty">
              Your wall is empty — and full of possibility.
              <br />
              Add your first resolution below.
            </p>
          )}
          {items.map((it) => (
            <article
              key={it.id}
              data-card={it.id}
              className="wall-card"
              style={{ borderColor: it.color }}
              onPointerDown={(e) => onCardPointerDown(e, it.id)}
              tabIndex={0}
              aria-label={`Resolution: ${it.text}. Drag to rearrange.`}
            >
              <span className="wall-card-icon" style={{ color: it.color }} aria-hidden="true">
                {iconGlyph(it.icon)}
              </span>
              <p className="wall-card-text">{it.text}</p>
              <span className="wall-card-cat">{it.category}</span>
              <span className="wall-card-actions">
                <button onClick={() => startEdit(it)} aria-label={`Edit ${it.text}`}>
                  Edit
                </button>
                <button
                  onClick={() => setItems(items.filter((x) => x.id !== it.id))}
                  aria-label={`Delete ${it.text}`}
                >
                  Delete
                </button>
              </span>
            </article>
          ))}
        </div>
        <p className="wall-hint">Drag cards to rearrange · {items.length}/7 resolutions</p>

        <form
          className="wall-form"
          onSubmit={(e) => {
            e.preventDefault();
            addItem(text);
          }}
        >
          <label className="wall-label" htmlFor="wall-text">
            {editingId ? "Edit resolution" : "New resolution"}
          </label>
          <div className="wall-form-row">
            <input
              id="wall-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. Read 12 books this year"
              maxLength={90}
              autoFocus
            />
            <button type="submit" className="gold-btn">
              {editingId ? "Save" : "Pin it ✦"}
            </button>
            {editingId && (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  setEditingId(null);
                  setText("");
                }}
              >
                Cancel
              </button>
            )}
          </div>
          <div className="wall-options">
            <label>
              Category
              <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="chip-group">
              <legend>Color</legend>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip ${color === c ? "chip-on" : ""}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                  aria-pressed={color === c}
                />
              ))}
            </fieldset>
            <fieldset className="chip-group">
              <legend>Icon</legend>
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  className={`chip icon-chip ${icon === ic ? "chip-on" : ""}`}
                  onClick={() => setIcon(ic)}
                  aria-label={`Icon ${ic}`}
                  aria-pressed={icon === ic}
                >
                  {iconGlyph(ic)}
                </button>
              ))}
            </fieldset>
          </div>
        </form>

        <div className="wall-ideas">
          <p>Need a spark? Tap an idea:</p>
          <div className="idea-row">
            {STARTER_IDEAS.map((idea) => (
              <button key={idea} type="button" className="idea-chip" onClick={() => addItem(idea)}>
                {idea}
              </button>
            ))}
          </div>
        </div>

        <div className="wall-export">
          <h3>Pin as Wallpaper</h3>
          <div className="wall-options">
            <label>
              Device
              <select value={device} onChange={(e) => setDevice(e.target.value as WallpaperDevice)} aria-label="Wallpaper size">
                <option value="phone">Phone · 1170 × 2532</option>
                <option value="desktop">Desktop · 1920 × 1080</option>
              </select>
            </label>
            <label>
              Style
              <select value={style} onChange={(e) => setStyle(e.target.value as WallpaperStyle)} aria-label="Wallpaper style">
                <option value="minimal">Minimal</option>
                <option value="starry">Starry Night</option>
                <option value="lanterns">Gold Lanterns</option>
              </select>
            </label>
            <label className="wall-motto">
              One-line motto (optional)
              <input
                value={motto}
                onChange={(e) => setMotto(e.target.value)}
                placeholder="Small steps, bright year."
                maxLength={70}
              />
            </label>
          </div>
          <div className="wall-export-actions">
            <button className="ghost-btn" onClick={() => void generate()}>
              Preview
            </button>
            <button className="gold-btn" onClick={() => void download()}>
              Download PNG
            </button>
            <button className="gold-btn" onClick={() => void share()}>
              Share
            </button>
          </div>
          {previewUrl && (
            <figure className="wall-preview">
              <img src={previewUrl} alt="Preview of your 2027 wallpaper" />
            </figure>
          )}
        </div>

        <div className="wall-share">
          <button className="gold-btn" onClick={() => void copyLink()}>
            Create yours — copy link
          </button>
          <button className="ghost-btn" onClick={() => void copyLink()}>
            Share with friends
          </button>
        </div>
      </div>
      {toast && (
        <div className="wall-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
