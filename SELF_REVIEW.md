# Verification — 2 December 2026

Ramanujan Day 2026 · “Prove It!” · G12-4 — Abinaav K & Annamalai M.

## What each page holds (every topic lives in one place)

| Page | Content |
| --- | --- |
| `/` Discover | Astrolabe opening and film card, mission and depth picker, glossary, the laboratory (connect → predict → reveal, 2D/3D), discovery notebook (five experiments), off-circle challenge, reflection |
| `/story` | Live hero figure, the statement, Rectangle Bridge, narrated film, familiar shapes, chords → sine addition; link cards to `/proof` and `/#condition` |
| `/playground` | Free sandbox: presets, visibility toggles, unlock-all, exact angles, snapping, decimals, undo/redo |
| `/proof` | Angle lens and similarity cutouts, then the seven-step proof (all steps in the HTML; prints in full) |
| `/quiz` | Six quick problems with fresh numbers, eight reasoning checks with the 25 cm template, formula-hidden final challenge |
| `/cheatsheet` | One-page memory card in the site theme; prints on one A4 page |

## Checks run

- **Unit (Flask):** routes, readable proof without JavaScript, service-worker policy, real 404 — pass.
- **Geometry (Node):** 10,000 cyclic identities, 10,000 off-circle inequalities, both similarity products, K inside AC, 1,000 constrained drags, 2,000 convex off-circle moves — pass (max identity error 2.2 × 10⁻¹⁵).
- **Browser (12 scenarios):** all six pages in both themes at 1440 px and 360 px, keyboard and touch dragging, proof steps, quiz scoring, offline navigation, rectangle bridge, video playback/seeking/speed, motion, laboratory, notebook persistence, off-circle restore, proof stations, reasoning checks and final challenge — pass. Run through a playwright-core harness; the axe accessibility scans were not executed in that environment.
- **Layout:** no horizontal overflow on any page at 1440, 1024, 768, 390 and 360 px in dark and light themes (60 combinations, real window resizes).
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

## Automatic demonstrations and layout follow-up · 4 December 2026

- Preserved the published `390831b` tree, which uses the requested `6cfebd0` base.
- Added automatic angle viewpoints, similarity rotation, Rectangle Bridge steps,
  familiar-shape cycling, chord movement and circle-to-wave tracing. Every demo
  has independent play/pause controls and stops for manual input or keyboard
  focus. Hidden tabs and offscreen demos stop their clocks. System reduced
  motion disables playback; live regions stay quiet during automatic updates.
- Similarity rotates about the triangle centroid. Bounds checks pass at maximum
  scale for nine orientations from −180° to 180°, including the endpoints.
- The equals badge shares the numeric grid row; its center matches both readings
  within one pixel at 320, 360, 600, 960 and 1440 px in both themes. Discover's
  notebook and condition headings now agree with checkpoints 03 and 04.
- All 15 unique browser scenarios pass across the final full/focused runs: the
  full run passed 14; the remaining automatic-cycle scenario passed after its
  test clock was changed to wait for visible animation. Coverage includes full
  bridge cycling, manual pause/resume, offscreen pause, reduced motion, offline
  modules, existing proof/video/quiz interactions, and accessibility on all six
  routes in both themes at desktop and 360 px. Four Flask tests and all existing
  numerical geometry checks pass. No geometry formula was changed.
- Visual review used Chromium screenshots. Physical devices and other browser
  engines were not tested.
