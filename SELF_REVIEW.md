# Verification — Geometry Observatory, 2 December 2026

The website now implements the supplied interactive educational specification. The original film, Rectangle Bridge, playground, written proof, practice quiz and printable memory card remain available alongside the new museum journey.

| Requirement | Implementation and evidence |
| --- | --- |
| Discovery before equation | Opening pins, endpoint connections and a prediction checkpoint; product panel remains hidden until a prediction. |
| Seven familiar objects | Clock, table, plate, stationary wheel, hoop, window and string frame share the same geometry; dissolve restores a neutral circle. |
| 2D and 3D | One planar coordinate model, projected into a rotatable/tiltable observatory. Pointer/keyboard vertex movement, zoom, pan, top view and reset. Camera changes leave measurements unchanged. |
| Three learning depths | Explorer, Understanding and Mathematician descriptions and additional detail; changing depth keeps the experiment. |
| Angle and similarity stations | Independent draggable chord viewers show 70° equality in one segment and the 110° supplementary case across it. Triangle cutouts rotate, reflect and scale from 3–4–5 to 6–8–10. |
| Proof and area model | Seven steps introduce the chosen K, same-chord angles, both AA correspondences, two product equations and addition. Single/double angle arcs and matching triangles accompany the text. Rectangle Bridge and film connect products to areas. |
| Exact examples | 3×4 rectangle: 25 = 9 + 16 cm². Non-rectangular 25 cm diameter example: AB=7, BC=24, CD=20, DA=15, AC=25, BD=20 cm. |
| Precision and condition test | Exact angle inputs, 5° drag snapping, keyboard refinement, undo/redo and six labelled distances. D can leave the circle while strict convexity and separation are retained. Restoration preserves point identities. |
| Discovery notebook | Five experiments, predictions, replay/reset, up to 50 locally saved trials, clear and JSON download. |
| Applied reasoning | Seven constructed measurement scenarios with units, hints, worked calculations and a link to load their actual model. |
| Assessment | Eight skills, progressive feedback and a final formula-hidden explanation covering condition, both triangle correspondences, products and addition. |
| Science and reflection | Historical chord application, conceptual physics links and visual space analogy are labelled separately. Closing reflection can be saved locally. |
| Access and motion | Pointer/keyboard controls, visible focus, labelled inputs, reading progress, theme switch, optional animation, replay and system reduced-motion support. No external JavaScript or stylesheet dependency. |

## Automated verification

- Four Flask tests cover six routes, readable written proof, service-worker policy and a real 404 response.
- Seeded numerical tests pass for 10,000 cyclic identities, 10,000 inequalities, both similarity products and angle correspondences, K inside AC, 1,000 constrained cyclic drags and 2,000 strictly convex off-circle moves. Both exact worked examples and stable identities on restoration pass.
- Maximum cyclic residual is 2.220446049250313e-15; maximum checked proof discrepancy is 1.8687273950490635e-12.
- Twelve browser tests cover all six pages in dark/light themes at 1440 px and 360 px; axe WCAG 2 A/AA and 2.1 AA scans; no horizontal document overflow; keyboard and touch; precision/history; seven proof steps; quiz answers; offline page navigation; normal/reduced motion; actual MP4 playback, seeking and speed; museum views/gallery/depth; notebook persistence; condition restoration; angle/similarity stations; units; eight skills; and the final explanation.
- Observatory redesign: one stylesheet for all pages, self-hosted fonts, consistent segment colours on every page (the story formula key and memory card previously disagreed), dark/light tokens checked at ≥ 4.5:1 for text. Fixed along the way: the broken “diagonals are equal” prediction option, the empty circle-to-wave station (never rendered), the square preset failing under reduced motion, and the “AP + KC” caption typo.
- The film is new: 60 s, 1920×1080, 30 fps silent H.264 (3.1 MB), five chapters covering the whole proof, ten caption cues, poster and transcript. Full-file decoding was checked and frames were inspected.
- Browser checks were run on 2 Dec through a playwright-core shim of the spec (all 12 pass); the axe scans were not run in that environment, so contrast was verified from the colour tokens instead.
- Desktop and mobile museum screenshots were inspected. The 3D panel uses a fixed high-contrast palette even in light theme. Nearby vertex labels spread apart. Offline caching includes page code, poster and captions; the MP4 is streamed or downloaded separately, and byte-range requests bypass the service worker.

## Limits

- No live host is configured. The public repository and source archive contain the full runnable Flask application and media.
- Automated access scans do not establish complete accessibility. Manual screen-reader testing, native iOS/Safari testing and sustained performance profiling on physical phones were not performed.
- The 3D display is an orthographic view of a flat circle, not a physical planetary model. Screen projection lengths are never used in calculations.
- Coordinates use JavaScript floating-point arithmetic. Products compare unrounded values; displayed values and ruler readings need separate tolerances.
- The final explanation checker recognises key terms and cannot judge every valid answer or detect every incorrect pairing. Progressive worked reasoning is available for comparison; teacher review is appropriate for alternative wording.
- The general all-point playground can create degenerate or crossing arrangements; it asserts the general inequality there. The museum's one-point condition test retains strict convexity. The cyclic proof is withheld during the museum's off-circle test.
- The proof/memory-card print styles are retained from the previous release. Physical printer output can vary. Two presenter-name placeholders remain as requested.
- No learner study was performed; the learning outcomes are design goals, not measured results.
