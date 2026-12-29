# Requirements — Happy New Year 2027

Source brief: user's attached specification (pasted_content.txt).

## Must-have (build order priority)
1. Personalized entry gate ("What's your name?") → "Welcome, [Name]. Let's step into 2027."
   - `?name=Rahul` deep links skip the prompt.
2. Glowing countdown to Jan 1, 2027; celebration mode after midnight.
3. "Begin the Journey" floating button; 5 zones + finale; progress indicator; "Skip to Finale".
4. Zones: Memory Lane (6 moments), Achievement Hall (3 achievements w/ dates),
   Project Showcase (3 projects, rotatable), Resolutions Garden (3 resolutions),
   Dream Room (5 wishes), Finale (launch fireworks, release lanterns, final message).
5. Text rules: 3 layers per item (3D label 2–5 words / hover teaser / 25–50 word
   side-panel story); 3D buttons 1–3 words; long text only in side panels.
6. Your 2027 Wall: starts empty, 3–7 visitor resolutions, category/color/icon,
   drag/edit/rearrange/delete, starter ideas, localStorage only, privacy note.
7. Wallpaper export: PNG via offscreen canvas; phone 1170×2532 (clock area clear),
   desktop 1920×1080; name + 2027 + motto; 3 styles; Download + Share (Web Share API).
8. Sharing: "Create yours" / "Share with friends" copy-link; credit line;
   Open Graph/social tags with custom preview image.
9. Performance/accessibility: responsive + touch, low-poly, lazy loading,
   30–60 FPS target, 2D fallback with same content, alt text, keyboard nav,
   contrast, reduce-motion option, loading screen with progress bar.
10. Deliverables: deployed site, clean source, README (edit guide + deploy steps).

## Content rule
Use the owner's exact content; do not invent facts. Missing content is
represented as clearly marked [PLACEHOLDER …] entries in
`client/src/content/site.ts` for the owner to fill in.

## Constraints
- Static frontend (server/database disabled) — the wall must be localStorage-only by design.
- Palette: midnight blue, gold, soft white; cinematic, warm, personal.
- Soft ambient music loop + subtle click/firework sounds with mute toggle.
