# Verification — 2 December 2026

Ramanujan Day 2026 · “Prove It!” · G12-4 — Abinaav K & Annamalai M.

## What each page holds (every topic lives in one place)

| Page | Content |
| --- | --- |
| `/` Discover | Astrolabe opening and film card, glossary, the laboratory (connect → predict → reveal, 2D/3D), off-circle challenge, and the draggable “Beyond the circle” construction |
| `/story` | Live hero figure, the statement, Rectangle Bridge, narrated film, familiar shapes, three worked examples with hidden solutions, chords → sine addition; link cards to `/proof` and `/#condition` |
| `/playground` | Free sandbox: presets, visibility toggles, unlock-all, exact angles, snapping, decimals, undo/redo, plus the discovery notebook (five experiments) |
| `/proof` | Angle lens and similarity cutouts, then the seven-step proof (all steps in the HTML; prints in full) |
| `/quiz` | Six quick problems with fresh numbers, eight reasoning checks with the 25 cm template, formula-hidden final challenge |
| `/cheatsheet` | One-page memory card in the site theme; prints on one A4 page |

## Checks run

- **Unit (Flask):** routes, readable proof without JavaScript, service-worker policy, unique page titles and descriptions, real 404 — pass.
- **Geometry (Node):** 10,000 cyclic identities, 10,000 off-circle inequalities, both similarity products, K inside AC, 1,000 constrained drags, 2,000 convex off-circle moves, and the beyond-the-circle K leaving AC when D moves inside — pass (max identity error 2.2 × 10⁻¹⁵).
- **Browser (13 scenarios):** all six pages in both themes at 1440 px and 360 px, keyboard and touch dragging, proof steps, quiz scoring, offline navigation, rectangle bridge, video playback/seeking/speed, motion, laboratory, playground notebook persistence, off-circle restore, the beyond-the-circle K construction, proof stations, reasoning checks and final challenge — pass. Axe accessibility scans ran in both themes at desktop and 360 px.
- **Layout:** no horizontal overflow on any page at 1440, 1024, 768, 390 and 360 px in dark and light themes. The film card stays above the fold at 1920 × 1080, 1536 × 864, 1440 × 900, 1366 × 768, 1280 × 800 and 1280 × 720.
- **Interaction sweep:** 185 clicks, option changes and drags across all pages — no script errors, no NaN/undefined in visible text.
- **Links and assets:** 19 internal links and anchors resolve; every service-worker file and font exists; one `<h1>` per page, no duplicate IDs, no unnamed controls, external links open with `rel=noopener`.
- **Film:** 60.0 s, 1920 × 1080, 30 fps, H.264 High@4.0 with AAC stereo (−15.9 LUFS); ten caption cues with no gaps match the spoken lines; no text reaches the frame edge.
- **Print:** memory card 1 A4 page; proof 3 pages with every step and reason.
- **Duplicates:** cross-page sentence comparison finds only the theorem statement itself repeated.
- **Contrast:** text colour tokens meet 4.5:1 on their backgrounds in both themes.

## Limits

- annamalai.techorigin.online returned Cloudflare error 1033 (its tunnel is offline) on 2 Dec; the link is correct but the site is hosted elsewhere.
- Not tested on physical iOS/Android devices or with a screen reader; automated checks are evidence, not a full accessibility audit.
- The final-explanation checker looks for key ideas only and cannot judge every valid wording.
- No live host is configured; GitHub Pages cannot run the Flask routes.
