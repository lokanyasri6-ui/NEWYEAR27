import { useState } from "react";

const gardenKey = (name: string) => `ny2027-personal-garden:${name.trim().toLowerCase()}`;

type GardenData = { becoming: string; resolutions2026: string[] };

function load(name: string): GardenData {
  try {
    const raw = localStorage.getItem(gardenKey(name));
    if (!raw) return { becoming: "", resolutions2026: [] };
    const parsed = JSON.parse(raw) as GardenData;
    return {
      becoming: typeof parsed.becoming === "string" ? parsed.becoming : "",
      resolutions2026: Array.isArray(parsed.resolutions2026) ? parsed.resolutions2026 : [],
    };
  } catch {
    return { becoming: "", resolutions2026: [] };
  }
}

export default function PersonalGarden({ visitorName, onClose }: { visitorName: string; onClose: () => void }) {
  const [data, setData] = useState<GardenData>(() => load(visitorName));
  const [draft, setDraft] = useState("");
  const [toast, setToast] = useState("");

  const save = (next: GardenData) => {
    setData(next);
    try {
      localStorage.setItem(gardenKey(visitorName), JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  const showToast = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2600);
  };

  const addResolution = () => {
    const v = draft.trim();
    if (!v) return;
    if (data.resolutions2026.length >= 7) {
      showToast("Up to 7 resolutions for 2026 — remove one to add another.");
      return;
    }
    save({ ...data, resolutions2026: [...data.resolutions2026, v] });
    setDraft("");
    showToast("Added to your private garden ✦");
  };

  return (
    <div className="wall-overlay" role="dialog" aria-modal="true" aria-label="My private Resolutions Garden">
      <div className="wall-panel garden-panel">
        <div className="wall-head">
          <div>
            <h2>My Resolutions Garden</h2>
            <p className="wall-sub">
              Your 2026 resolutions and what you want to become in 2027 — <strong>100% private, only on this device.</strong>
            </p>
          </div>
          <button className="ghost-btn" onClick={onClose} aria-label="Close your garden">
            ✕ Close
          </button>
        </div>

        <div className="garden-note" role="note">
          <strong>Individual &amp; private — both ways.</strong> The person who shared this link cannot see
          anything you write here, and you cannot see theirs. There is no server and no account: this
          stays in this browser on this device only.
        </div>

        <section className="garden-section">
          <h3>What I want to become in 2027</h3>
          <p className="garden-hint">One line about the person you are becoming — not just what you will do.</p>
          <div className="wall-form-row">
            <input
              value={data.becoming}
              onChange={(e) => save({ ...data, becoming: e.target.value })}
              placeholder="e.g. A calm, healthy and confident person"
              maxLength={90}
              aria-label="What I want to become in 2027"
            />
          </div>
          {data.becoming.trim() && (
            <p className="garden-becoming">“In 2027, I am becoming: {data.becoming.trim()}”</p>
          )}
        </section>

        <section className="garden-section">
          <h3>My resolutions in 2026</h3>
          <p className="garden-hint">The resolutions you set for 2026 — what you promised yourself, and how it went.</p>
          {data.resolutions2026.length === 0 ? (
            <p className="wall-empty garden-empty">Your garden is waiting for its first lantern.</p>
          ) : (
            <ul className="garden-list">
              {data.resolutions2026.map((r, i) => (
                <li key={i} className="garden-item">
                  <span className="garden-item-icon" aria-hidden="true">🏮</span>
                  <span className="garden-item-text">{r}</span>
                  <button
                    className="ghost-btn garden-del"
                    onClick={() =>
                      save({ ...data, resolutions2026: data.resolutions2026.filter((_, j) => j !== i) })
                    }
                    aria-label={`Remove ${r}`}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="wall-form-row"
            onSubmit={(e) => {
              e.preventDefault();
              addResolution();
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Wake up early and exercise"
              maxLength={90}
              aria-label="Add a 2026 resolution"
            />
            <button type="submit" className="gold-btn">
              Add lantern ✦
            </button>
          </form>
          <p className="garden-hint">{data.resolutions2026.length}/7 lanterns lit</p>
        </section>

        <p className="garden-note garden-note-soft">
          Want your goals for 2027 as colourful cards instead? That’s <strong>Your 2027 Wall</strong> in
          the finale — also private, also only on this device. The garden is about who you were in 2026
          and who you are becoming; the wall is what you will do next.
        </p>
      </div>
      {toast && (
        <div className="wall-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
