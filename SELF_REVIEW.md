# Verification — 3 December 2026

Ramanujan Day 2026 · “Prove It!” · G12-4 — Abinaav K & Annamalai M.

## What each page holds

| Page | Content |
| --- | --- |
| `/` Discover | Astrolabe and film card, Watch → Prove → Try, the promise line, collapsed glossary, the laboratory (connect → predict → reveal, 2D/3D), the off-circle challenge, and the draggable “Beyond the circle” construction |
| `/story` | Live hero figure, the statement, Rectangle Bridge, narrated film, familiar shapes, three worked examples with diagrams and hidden solutions, chords → sine addition; link cards to `/proof` and `/#condition` |
| `/playground` | Free sandbox: presets, visibility toggles, unlock-all, exact angles, snapping, decimals, undo/redo, plus the discovery notebook moved from Discover |
| `/proof` | Angle lens and similarity cutouts, then the circle callout (“Where did we need the circle?” and why K was chosen), then the seven-step proof (all steps in the HTML; prints in full) |
| `/quiz` | Six quick problems with fresh numbers, eight reasoning checks with the 25 cm template, formula-hidden final challenge |
| `/cheatsheet` | One-page memory card in the site theme with the new statement hook, the beyond-the-circle note, and the proof in seven moves; prints on one A4 page |

## Checks run

- **Unit (Flask, 5 tests):** routes, readable proof without JavaScript, service-worker policy and new cached scripts, unique page titles and descriptions (six of each; the home title contains “Ptolemy’s Theorem”), real 404 — pass.
- **Geometry (Node):** 10,000 cyclic identities, 10,000 off-circle inequalities, both similarity products, angle correspondences, K inside AC, 1,000 constrained drags, 2,000 convex off-circle moves, the three presets, and the beyond-the-circle K (on AC when cyclic; off AC with D inside; both products preserved) — pass (max identity error 2.2 × 10⁻¹⁵).
- **Browser (Playwright, 15 scenarios):** all six pages in both themes at 1440 px and 360 px, keyboard and touch dragging, proof steps, quiz scoring, offline navigation, rectangle bridge, video playback/seeking/speed, motion, laboratory, playground notebook persistence, off-circle restore, the beyond-the-circle K by button, keyboard and pointer drag, proof stations, reasoning checks and final challenge — pass. Axe accessibility scans ran in both themes at desktop and 360 px.
- **First screen:** the film card stays above the fold at 1920 × 1080, 1920 × 950, 1536 × 864, 1440 × 900, 1366 × 768, 1280 × 800 and 1280 × 720, and the three Watch → Prove → Try buttons are present — pass.
- **Layout:** no horizontal overflow on any page at 1440 px and 360 px; visually checked at 1920 × 1080, 1366 × 768 and 390 × 844 in light and dark. No clipping of the film card.
- **Links and assets:** 147 links across the six pages, every `#` anchor resolves, one `<h1>` per page, no duplicate IDs, and every service-worker shell path returns 200.
- **Contrast:** axe WCAG A/AA rules pass in both themes; dial numbers and small labels use brighter `--muted` / `--subtle` tokens.
- **Print:** the memory card measures within one A4 content area and produces a one-page PDF in print emulation. The proof keeps every step and reason in the printout.
- **Film:** the checked-in 60.0 s, 1920 × 1080 local MP4 plays, seeks and changes speed; no external video or script dependency is used.

## Limits

- Not tested on physical iOS/Android devices or with a screen reader; automated checks are evidence, not a full accessibility audit.
- Browser checks ran Chromium via Playwright, not Safari or Firefox.
- The service worker deliberately leaves MP4 requests to the browser, so offline navigation covers the pages and local assets but not the film stream itself. The film still plays from a local copy.
- No live host is configured; GitHub Pages cannot run the Flask routes.
- The final-explanation checker looks for key ideas only and cannot judge every valid wording.
