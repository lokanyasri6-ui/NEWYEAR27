// ─────────────────────────────────────────────────────────────────────────────
// EDIT EVERYTHING HERE. This is the ONLY file you need to touch to personalize
// the site. Replace every [PLACEHOLDER …] with your real text, dates and links.
// Nothing here is invented — placeholders are intentional and clearly marked.
// ─────────────────────────────────────────────────────────────────────────────

export const OWNER = {
  name: "[MY NAME]",
  link: "[MY LINK]",
  finalMessage:
    "[MY FINAL MESSAGE — write one warm closing line for your visitors here, e.g. “Thank you for walking through my year. Here’s to a kinder, braver 2027 — together.”]",
};

export type StoryItem = {
  id: string;
  label: string; // 2–5 words, shown in 3D
  teaser: string; // one sentence, shown on hover
  story: string; // 25–50 words, shown in the side panel on click
  meta?: string; // e.g. a date
  link?: string; // e.g. a project URL
  color: number; // hex used for the glowing 3D object
};

export const ZONES = [
  { id: "memory", title: "Memory Lane", subtitle: "The Year That Made Me" },
  { id: "achievements", title: "Achievement Hall", subtitle: "Proof I Kept Going" },
  { id: "projects", title: "Project Showcase", subtitle: "Things I Brought to Life" },
  { id: "garden", title: "My Resolutions Garden", subtitle: "Growing Into 2027" },
  { id: "dreams", title: "Dream Room", subtitle: "What I'm Reaching For" },
  { id: "finale", title: "Happy New Year 2027", subtitle: "A sky full of wishes" },
] as const;

export type ZoneId = (typeof ZONES)[number]["id"];

// Short names shown under the numbered journey circles
export const ZONE_SHORT: Record<ZoneId, string> = {
  memory: "Memories",
  achievements: "Achievements",
  projects: "Projects",
  garden: "Resolutions",
  dreams: "Dreams",
  finale: "Finale",
};

// Distinct colour per zone circle
export const ZONE_COLORS: Record<ZoneId, string> = {
  memory: "#ffd27a",
  achievements: "#ffc94d",
  projects: "#7ae0ff",
  garden: "#8affd1",
  dreams: "#c3b2ff",
  finale: "#ff9d7a",
};

// A story is "real" only when its owner has replaced the placeholder text.
// Placeholder items are never shown as stories in the 3D scene or panels.
export function isRealItem(item: StoryItem): boolean {
  const bad = (s?: string) => !s || s.includes("[") || s.toUpperCase().includes("PLACEHOLDER");
  return !bad(item.label) && !bad(item.teaser) && !bad(item.story);
}

// Floating 3D labels are capped at 3 words; longer text lives in the panel.
export function shortLabel(item: StoryItem): string {
  if (!isRealItem(item)) return "Coming soon";
  return item.label.trim().split(/\s+/).slice(0, 3).join(" ");
}

export function isPlaceholderText(s?: string): boolean {
  return !s || s.includes("[") || s.toUpperCase().includes("PLACEHOLDER");
}

export const MEMORIES: StoryItem[] = [
  {
    id: "m1",
    label: "[PLACEHOLDER — Memory 1]",
    teaser: "[One-sentence teaser for this moment.]",
    story:
      "[25–50 word story: what happened, who was there, and why it stayed with you. Replace this placeholder with your real memory.]",
    meta: "[date]",
    color: 0xffd27a,
  },
  {
    id: "m2",
    label: "[PLACEHOLDER — Memory 2]",
    teaser: "[One-sentence teaser for this moment.]",
    story:
      "[25–50 word story: what happened, who was there, and why it stayed with you. Replace this placeholder with your real memory.]",
    meta: "[date]",
    color: 0xff9d7a,
  },
  {
    id: "m3",
    label: "[PLACEHOLDER — Memory 3]",
    teaser: "[One-sentence teaser for this moment.]",
    story:
      "[25–50 word story: what happened, who was there, and why it stayed with you. Replace this placeholder with your real memory.]",
    meta: "[date]",
    color: 0x9fd8ff,
  },
  {
    id: "m4",
    label: "[PLACEHOLDER — Memory 4]",
    teaser: "[One-sentence teaser for this moment.]",
    story:
      "[25–50 word story: what happened, who was there, and why it stayed with you. Replace this placeholder with your real memory.]",
    meta: "[date]",
    color: 0xc3b2ff,
  },
  {
    id: "m5",
    label: "[PLACEHOLDER — Memory 5]",
    teaser: "[One-sentence teaser for this moment.]",
    story:
      "[25–50 word story: what happened, who was there, and why it stayed with you. Replace this placeholder with your real memory.]",
    meta: "[date]",
    color: 0x8affd1,
  },
  {
    id: "m6",
    label: "[PLACEHOLDER — Memory 6]",
    teaser: "[One-sentence teaser for this moment.]",
    story:
      "[25–50 word story: what happened, who was there, and why it stayed with you. Replace this placeholder with your real memory.]",
    meta: "[date]",
    color: 0xffe9a8,
  },
];

export const ACHIEVEMENTS: StoryItem[] = [
  {
    id: "a1",
    label: "[PLACEHOLDER — Achievement 1]",
    teaser: "[One-sentence teaser for this achievement.]",
    story:
      "[25–50 word story: what you set out to do, the hard part, and what finishing it proved to you. Replace this placeholder.]",
    meta: "[date]",
    color: 0xffd27a,
  },
  {
    id: "a2",
    label: "[PLACEHOLDER — Achievement 2]",
    teaser: "[One-sentence teaser for this achievement.]",
    story:
      "[25–50 word story: what you set out to do, the hard part, and what finishing it proved to you. Replace this placeholder.]",
    meta: "[date]",
    color: 0xffc94d,
  },
  {
    id: "a3",
    label: "[PLACEHOLDER — Achievement 3]",
    teaser: "[One-sentence teaser for this achievement.]",
    story:
      "[25–50 word story: what you set out to do, the hard part, and what finishing it proved to you. Replace this placeholder.]",
    meta: "[date]",
    color: 0xffe29a,
  },
];

export const PROJECTS: StoryItem[] = [
  {
    id: "p1",
    label: "[PLACEHOLDER — Project 1]",
    teaser: "[One-sentence teaser: what this project is.]",
    story:
      "[25–50 word story: why you built it, what it does, and who it helps. Replace this placeholder with your real project story.]",
    meta: "[1–2 line summary]",
    link: "[https://…]",
    color: 0x7ae0ff,
  },
  {
    id: "p2",
    label: "[PLACEHOLDER — Project 2]",
    teaser: "[One-sentence teaser: what this project is.]",
    story:
      "[25–50 word story: why you built it, what it does, and who it helps. Replace this placeholder with your real project story.]",
    meta: "[1–2 line summary]",
    link: "[https://…]",
    color: 0xb79cff,
  },
  {
    id: "p3",
    label: "[PLACEHOLDER — Project 3]",
    teaser: "[One-sentence teaser: what this project is.]",
    story:
      "[25–50 word story: why you built it, what it does, and who it helps. Replace this placeholder with your real project story.]",
    meta: "[1–2 line summary]",
    link: "[https://…]",
    color: 0x8affc1,
  },
];

export const RESOLUTIONS: StoryItem[] = [
  {
    id: "r1",
    label: "[PLACEHOLDER — Resolution 1]",
    teaser: "[One-sentence teaser for this resolution.]",
    story:
      "[25–50 word story: why this matters in 2027 and the first small step you will take. Replace this placeholder.]",
    color: 0xffb3c7,
  },
  {
    id: "r2",
    label: "[PLACEHOLDER — Resolution 2]",
    teaser: "[One-sentence teaser for this resolution.]",
    story:
      "[25–50 word story: why this matters in 2027 and the first small step you will take. Replace this placeholder.]",
    color: 0xffd27a,
  },
  {
    id: "r3",
    label: "[PLACEHOLDER — Resolution 3]",
    teaser: "[One-sentence teaser for this resolution.]",
    story:
      "[25–50 word story: why this matters in 2027 and the first small step you will take. Replace this placeholder.]",
    color: 0x9fd8ff,
  },
];

export const WISHES: StoryItem[] = [
  {
    id: "w1",
    label: "[PLACEHOLDER — Wish 1]",
    teaser: "[One-sentence teaser for this wish.]",
    story:
      "[25–50 word story: what this wish looks like when it comes true. Replace this placeholder with your real wish.]",
    color: 0xc3b2ff,
  },
  {
    id: "w2",
    label: "[PLACEHOLDER — Wish 2]",
    teaser: "[One-sentence teaser for this wish.]",
    story:
      "[25–50 word story: what this wish looks like when it comes true. Replace this placeholder with your real wish.]",
    color: 0x8affd1,
  },
  {
    id: "w3",
    label: "[PLACEHOLDER — Wish 3]",
    teaser: "[One-sentence teaser for this wish.]",
    story:
      "[25–50 word story: what this wish looks like when it comes true. Replace this placeholder with your real wish.]",
    color: 0xffd27a,
  },
  {
    id: "w4",
    label: "[PLACEHOLDER — Wish 4]",
    teaser: "[One-sentence teaser for this wish.]",
    story:
      "[25–50 word story: what this wish looks like when it comes true. Replace this placeholder with your real wish.]",
    color: 0xff9d7a,
  },
  {
    id: "w5",
    label: "[PLACEHOLDER — Wish 5]",
    teaser: "[One-sentence teaser for this wish.]",
    story:
      "[25–50 word story: what this wish looks like when it comes true. Replace this placeholder with your real wish.]",
    color: 0x9fd8ff,
  },
];

export const ZONE_ITEMS: Record<Exclude<ZoneId, "finale">, StoryItem[]> = {
  memory: MEMORIES,
  achievements: ACHIEVEMENTS,
  projects: PROJECTS,
  garden: RESOLUTIONS,
  dreams: WISHES,
};

export const STARTER_IDEAS = [
  "Read 12 books",
  "Walk 30 minutes a day",
  "Save a little every month",
  "Learn one new skill",
  "Call family every week",
  "Write a journal entry daily",
  "Sleep by 11pm",
  "Cook one new recipe a month",
  "Take one photo a day",
  "Be kinder to myself",
];
