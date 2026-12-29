# Architecture — Happy New Year 2027

## Stack
- React 19 + Vite + TypeScript (static frontend, no server/database)
- Three.js (WebGL) in `client/src/three/world.ts` — one connected world along the Z axis
- Tailwind CSS 4 for UI chrome (HUD, panels, wall)
- WebAudio for generated ambience/clicks/fireworks (no audio files)
- localStorage only for "Your 2027 Wall" (privacy requirement — no backend)

## World layout (single scene, guided camera)
Camera glides between zones at z = -30 (Memory Lane), -60 (Achievement Hall),
-90 (Project Showcase), -120 (Resolutions Garden), -150 (Dream Room), -182 (Finale).
A lantern-lined path, starfield, drifting sparkles, fog, shadows and warm point
lights connect everything into one continuous world.

- Memory Lane: floating glowing orbs (6)
- Achievement Hall: gold trophy monuments (3)
- Project Showcase: holographic podiums (3) — drag to rotate
- Resolutions Garden: glowing tree with lantern resolutions (3)
- Dream Room: floating constellation wishes (5) joined by lines
- Finale: "Happy New Year 2027" sky — launch fireworks, release lanterns

All 3D objects are low-poly procedural geometry (no external GLB files needed);
labels are canvas-generated sprites. Raycasting powers hover teasers and clicks.

## Content
All owner content lives in `client/src/content/site.ts` with clearly marked
[PLACEHOLDER …] entries. Each item has label (2–5 words, in 3D), teaser
(one sentence, on hover) and story (25–50 words, side panel on click).

## Features
- Personalized gate + `?name=` deep links; countdown to 2027-01-01 with
  celebration mode (auto fireworks/confetti-style bursts) after midnight
- Progress dots + "Skip to Finale"; mute toggle; reduce-motion toggle
- Your 2027 Wall: add 3–7 resolutions (category/color/icon), drag/edit/delete,
  starter ideas, localStorage persistence, privacy note
- Wallpaper export: offscreen canvas PNG — phone 1170×2532 (clock area clear),
  desktop 1920×1080; styles Minimal / Starry Night / Gold Lanterns;
  Download + Web Share API
- 2D fallback with identical content when WebGL is unavailable/slow
- Loading screen with progress bar; keyboard focus styles; alt/aria labels

## Design
Cinematic midnight blue + gold + soft white. Georgia/Playfair serif for
headlines, system sans for UI. Warm lantern glow against a cool night sky.
