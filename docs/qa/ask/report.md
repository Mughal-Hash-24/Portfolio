# Ask My AI — QA evidence

Date: 2026-12-23
Scope: `/ask` redesign ("The Answer Receiver") — hero tuner, pinned scan, streaming chat console, paper manual, footer fold and live dial. The live `/api/ask` stream was exercised locally.

## Checks

- `npm run lint` — pass
- `npm run typecheck` — pass
- `npm run format:check` — pass
- `npm run build` — pass (`/ask` prerendered static)
- Content counts come from `src/content/ask`: 21 projects, 7 experience entries, 7 skill groups, 11 honors (46 entries total).
- Responsive check at 1440×900, 1280×800, 1024×768, 768×900 and 390×844; 320×700 shows no horizontal overflow.
- Keyboard: skip link is the first tab stop and jumps to `#ask-record`; FAQ rows toggle with Enter; focus states are visible over dark and paper grounds.
- `prefers-reduced-motion: reduce`: no boot overlay, no pinned scan and no fold; every section shows its final static state (verified at 1440×900).
- Overlap/alignment probe at all five widths across hero, scan (intro, mid-lock, lock end, rail handover), chat, wipe sheet, manual, fold and footer returned no unintended text collisions, clipped lines, off-screen text or horizontal overflow. Remaining flagged rows were intentional: varying bar heights, collapsed FAQ answers clipped by `overflow: hidden`, and footer content layered behind the folded page.
- Frame pacing: headless Chromium at 1280×800 sweeping the whole pinned scan over 4.5 s — 271 frames, mean 16.67 ms, p95 16.7 ms, max 16.8 ms, 0 frames over 20 ms.
- Live chat: starter, channel and footer "Ask the AI this" paths stream from `/api/ask`; an aborted fetch shows the error alert with manual and email links; the footer dial swaps real FAQ answers and moves the needle.
- Assets: no Mojang assets, audio, textures, panoramas or development-only derivatives were added.

## Screenshots (1440×900 / 390×844)

- `desktop-hero.jpg` — hero with tick scale and channel buttons
- `desktop-scan.jpg` — signature scan, four channels locked
- `desktop-console.jpg` — chat console empty state
- `desktop-answer.jpg` — live streamed answer
- `desktop-manual.jpg` — manual with an open answer
- `desktop-fold.jpg` — manual closing page before the fold
- `desktop-footer.jpg` — footer live-demo dial
- `mobile-hero.jpg` — mobile hero
- `mobile-scan.jpg` — mobile scan
- `mobile-console.jpg` — mobile chat console
- `mobile-manual.jpg` — mobile manual with an open answer
- `mobile-footer.jpg` — mobile footer dial
