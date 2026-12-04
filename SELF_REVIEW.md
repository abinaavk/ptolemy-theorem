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

## Film & Story closing sections — 4 December 2026

- Implemented both supplied visual references as Ptolemy-specific sections at the end of `/story`: portrait and timeline, then four illustrated legacy cards.
- Historical reading: University of St Andrews MacTutor biography, Museo Galileo, Oxford History of Science Museum and James Evans’s Oxford chapter on Ptolemy. Dates of personal events are not invented. The Earth-centred model is presented as historical.
- Portrait: Theodor de Bry’s later interpretation, public-domain/CC0 reproduction from https://commons.wikimedia.org/wiki/File:Ptol.jpg. Original JPEG is embedded without modification in a local SVG image container, so no third-party image request is required. Four decorative SVG illustrations are original code assets in the template.
- Passed six relevant existing browser scenarios: accessibility and layout for six routes in dark/light themes at desktop/360 px; story keyboard and presets; film seeking/speed and Rectangle Bridge; normal-motion reveals; offline navigation. Four Flask tests also pass.
- Additional direct browser checks pass at 320, 360, 600, 960 and 1440 px in both themes: no page or section overflow, four timeline entries and cards, local portrait loading, normal-motion reveals and offline portrait loading. Desktop and mobile screenshots inspected.
- Preserved the published automatic demonstrations and earlier layout fixes. Only historical sections, scoped styles, reveal targets, offline cache and documentation changed. Physical-device testing was not performed.


## Memory card redesign — 4 December 2026

Replaced the dense card with a field-note layout: a prominent identity, a clean cyclic diagram, two separate proof constructions, a complete “Split. Match. Add.” argument, a 3–4–5 rectangle example, and a conditions checklist. The existing QR code and presenter credits remain. Dedicated card styling leaves the other pages intact; the offline cache includes the new stylesheet.

Verification: four Flask tests; card layouts at 320, 360, 600, 960 and 1440 px in both themes; four automated accessibility scans (desktop/mobile in both themes); print-button invocation; offline page and stylesheet loading; and no browser page errors. The PDF is checked for one A4 page and inspected visually, alongside desktop and mobile previews. The existing all-page accessibility scenarios in both themes and the all-route offline scenario also pass (three browser tests). All diagram vertices are verified on the circle, and the auxiliary point matches the copied angle within vector rounding. Physical printing and physical devices are not tested.


## Visual memory card, second revision — 4 December 2026

Rebuilt the card around a forest-green opening and cream notes. One large labelled circle and a vertically arranged, colour-matched identity replace the three repeated proof diagrams. “Cross. Pair. Add.”, a proportional 7–24–25 cm rectangle and a concise proof reminder reduce reading load. The existing website QR, presenter names, event credits and full-proof link remain.

Verification: four Flask tests and three existing browser scenarios pass (all six routes, both themes at desktop/360 px, and all-route offline navigation). Direct card checks cover 320, 360, 600, 960 and 1440 px in both themes, including WCAG A/AA scans and no horizontal overflow. Desktop/mobile screenshots and the complete single-page A4 PDF were inspected. Print colours retain legible light lines against the green panel. Fonts and graphics load locally and the card stylesheet loads offline. The main circle coordinates are unchanged from the verified geometry; the rectangle drawing has the exact 24:7 aspect ratio. Physical devices and physical printing were not tested.


## Picture-equation memory card, third revision — 4 December 2026

Replaced the rejected green card with a white, cobalt and lime composition, strong sans-serif title and three matching diagrams that form the theorem itself. Each panel highlights only the lengths in its product. The phone layout stacks the equation in reading order. The lower section contains an exact 24:7 rectangle, a labelled K construction, both similarity products and the addition step. The working QR, presenter/event credits and full-proof link remain. Dedicated CSS scopes the visual changes to the card; the service-worker revision refreshes its offline assets.

Verification: four Flask tests pass. The old slogan-only route assertion now checks the accessible theorem statement. Direct card checks pass at 320, 360, 600, 960 and 1440 px in both themes, including WCAG A/AA scans, no overflow, offline CSS/content, print-button invocation, readable content without JavaScript and no page errors. Desktop/mobile screenshots and the complete single-page A4 PDF were inspected. Physical printing and devices were not tested. The three existing browser scenarios also pass: accessibility across all six pages in both themes at desktop/360 px, and offline navigation across all routes. Four cyclic diagrams and both K similarity products were checked numerically within coordinate rounding. Earlier redesign entries above are historical; this section describes the current card. Visual acceptance remains for the user to judge.


## Reference colour theme — 4 December 2026

Applied both user-supplied references: vivid lime title/footer, lavender surround and memory cue, white paper, rounded panels and bold typography. Retained all theorem diagrams, text, example, proof, QR and credits. Changed only the memory template/CSS, cache version and these release notes.

- Four Flask checks pass.
- Targeted card checks pass at 320, 360, 600, 960 and 1440 px in both themes: WCAG A/AA, no overflow, offline styles/content, print action, no-JavaScript content/links and no page errors.
- Existing all-route light-theme accessibility/layout and all-route offline tests pass. The broader dark-theme scenario was interrupted twice by Chromium process/page crashes on unchanged Home/Story routes; it is not recorded as passed. Card-specific dark-theme checks pass.
- Desktop, mobile and print screenshots inspected. Complete card is 1034 px tall at the A4 content width; generated PDF contains one A4 page with footer and QR.
- Physical devices, other browser engines and physical printing were not tested.


## Discover feedback and completed memory-card theme — 4 December 2026

Kept the mission question and four points while removing its depth selector. Step 2 now gives a themed modal with an explicit verdict, reason, current measurements and next-step link. Step 3 explains the workflow, requires a totals-agree/totals-differ prediction, grades against unrounded geometry with the existing 10⁻⁹ cm² tolerance, and records the result. Optional free-text reasons are saved without automatic grading. Popup values are a snapshot of the tested shape. Closing returns keyboard focus; reduced motion, themes, phone layouts and offline use are supported. Includes the previously verified lime/lavender memory-card theme that remained unpublished after an interrupted run.

Verification: four Flask checks and all numerical geometry checks pass (10,000 cyclic identities, 10,000 inequalities, 1,000 constrained cyclic drags, 2,000 convex off-circle moves). Three focused Discover browser scenarios pass, including all three rule choices, both trial choices on/off the circle, missing-choice validation, focus return and notebook persistence. The popup matrix covers 20 theme/width/verdict combinations at 320, 360, 600, 960 and 1440 px, accessibility, overflow, offline use and motion settings. Browser test setup uses the installed headless build and bundled fontconfig; an earlier run without that configuration produced missing SVG glyphs, and the newer build interrupted broader scans. Physical devices, physical printing and other browser engines were not tested.

Final complete browser suite: **16/16 passed**, including all-route accessibility/layout in both themes and the final K construction. Earlier interrupted checks above are diagnostic history, not the final result.
