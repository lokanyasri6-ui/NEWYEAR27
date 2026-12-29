# Happy New Year 2027 — A Journey Through Light

A premium, immersive 3D New Year website built with React, Three.js (WebGL)
and Tailwind CSS. One connected 3D world with a guided camera: a welcome gate,
a glowing countdown, five zones (Memory Lane, Achievement Hall, Project
Showcase, Resolutions Garden, Dream Room), a fireworks finale, and a private
"Your 2027 Wall" that visitors can export as a phone/desktop wallpaper.

Everything is a static frontend — there is **no database and no server**.
Each visitor's wall is stored only in their own browser (`localStorage`).

---

## Quick start

```bash
pnpm install
pnpm dev:static        # local dev on http://localhost:3000
```

Personalized links: append `?name=Rahul` to skip the name gate and greet
that person directly, e.g. `https://your-site.com/?name=Rahul`.

---

## Editing your content (start here)

**One file controls almost everything: `client/src/content/site.ts`**

It ships with clearly marked `[PLACEHOLDER …]` entries — replace them with
your real content. Nothing is invented; placeholders are intentional.

| What | Where in `site.ts` |
| --- | --- |
| Your name + link (footer credit) | `OWNER.name`, `OWNER.link` |
| Your closing message (finale) | `OWNER.finalMessage` |
| 6 key moments | `MEMORIES` |
| 3 achievements + dates | `ACHIEVEMENTS` |
| 3 projects + summaries + links | `PROJECTS` |
| 3 resolutions | `RESOLUTIONS` |
| 5 wishes | `WISHES` |
| Starter ideas on the wall | `STARTER_IDEAS` |

Each item follows the three-layer rule from the brief:

- `label` — 2–5 words, shown as a glowing label in the 3D scene
- `teaser` — one sentence, shown on hover
- `story` — 25–50 words, shown in the side panel when clicked
- `meta` — optional date/summary line; `link` — optional project URL
- `color` — hex color of the glowing 3D object (e.g. `0xffd27a`)

### Photos and custom 3D assets (optional)

The scene uses low-poly procedural geometry (orbs, trophies, podiums, a tree,
constellations), so no model files are required. If you later want a GLB/GLTF
model, drop it in `client/public/models/` and load it in
`client/src/three/world.ts` with `GLTFLoader` — the zone builders there are
organized by zone (`buildZone`) so each zone is easy to find and extend.

For photos, add images to `client/public/` and reference them from the side
panel (`story` field area) if you wish.

---

## How the site works

| Area | File |
| --- | --- |
| Page shell: gate, countdown, HUD, journey bar, side panel, finale controls | `client/src/pages/Home.tsx` |
| 3D world: zones, camera glide, fireworks, lanterns, picking | `client/src/three/world.ts` |
| Ambient music + click/firework sounds (WebAudio, no audio files) | `client/src/three/sound.ts` |
| Your 2027 Wall (add/edit/drag/delete, localStorage) | `client/src/components/Wall.tsx` |
| Wallpaper PNG renderer (phone 1170×2532 / desktop 1920×1080) | `client/src/three/wallpaper.ts` |
| Social preview image | `client/public/og-image.svg` |
| SEO / Open Graph tags | `client/index.html` |

Notes:

- **Countdown** targets January 1, 2027 (local time). After midnight the site
  switches to celebration mode with automatic fireworks in the finale.
- **Wallpaper**: phone renders at 1170×2532 with the lock-screen clock area
  left clear; three styles (Minimal, Starry Night, Gold Lanterns). Download
  works everywhere; Share uses the Web Share API where available.
- **Fallback**: if WebGL is unavailable, the same content appears as a
  readable 2D page. A "Reduce motion" toggle and `prefers-reduced-motion`
  are respected; the mute toggle silences ambience and effects.

---

## Deploy to Vercel

```bash
pnpm install
pnpm build:static      # outputs to dist/public
```

1. Push this repo to GitHub.
2. In vercel.com → **Add New Project** → import the repo.
3. Framework preset: **Vite**. Build command: `pnpm build:static`.
   Output directory: `dist/public`.
4. Deploy. Then update the Open Graph image URL in `client/index.html`
   (`og:image`) to your production URL for correct social previews.

## Deploy to Netlify

1. Push this repo to GitHub.
2. In netlify.com → **Add new site → Import an existing project** → pick the repo.
3. Build command: `pnpm build:static` · Publish directory: `dist/public`.
4. Deploy, then update `og:image` in `client/index.html` as above.

Either way, no environment variables or backend are needed.

---

## Performance & accessibility

- Low-poly geometry, capped pixel ratio, lazy scene build, loading screen
  with progress bar — targeted at 30–60 FPS on mid-range phones.
- Fully responsive with touch controls (tap objects, drag project podiums,
  drag wall cards). Keyboard-focus styles, ARIA labels, readable contrast,
  and a reduce-motion option are included.
- Tested on desktop and mobile viewports before delivery.

## Privacy

"Your 2027 Wall" and the private Resolutions Garden never leave the
visitor's device. They are stored only in `localStorage`, keyed by the name
the visitor entered (e.g. `ny2027-wall:rahul`), so a different name on the
same device starts with an empty garden/wall. There is no database and no
account. Note: the name is not a password — on a shared device, someone who
types exactly the same name would see that same garden/wall. On separate
phones, everything stays separate.
