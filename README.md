# Ptolemy — the geometry observatory

Interactive Flask geometry story to explore and prove Ptolemy’s theorem.

**Tech stack:** Python, Flask, HTML/CSS, SVG and vanilla JavaScript; self-hosted fonts.

**Status:** TODO — owner to confirm active / finished / archived. See the existing verification notes for current implementation limits.


A Flask science-museum journey through Ptolemy’s theorem, for Ramanujan Day 2026, **“Prove It!” — G12-4**. Connect four pins, predict a relationship, test it in linked 2D and 3D views, then explain it through angles, similarity and the Rectangle Bridge.

It includes a four-point mission (Connect, Predict, Test, Explain), a linked 2D/3D laboratory, five notebook experiments, an angle lens and triangle cutouts, the seven-step proof, the exact 25 cm template, six quick problems, eight reasoning checks, a formula-hidden final explanation and a narrated one-minute film. Each topic lives on exactly one page. Made by **Abinaav K** ([abinaavk.com](https://abinaavk.com)) and **Annamalai M** ([annamalai.techorigin.online](https://annamalai.techorigin.online)).

**Observatory redesign.** One stylesheet now serves every page: a night-sky observatory theme (dark) and an astronomer’s-notebook theme (light), self-hosted Fraunces / Inter / JetBrains Mono, an animated astrolabe hero whose live products never separate, a sticky journey bar that tracks your section, and one colour meaning everywhere — **AB & CD teal, AD & BC amber, AC blue dashed, BD purple dashed**, equal angles as brass single arcs and rose double arcs. The film is a new one-minute, 1080p cut of the whole proof.

## Run locally

Requires Python 3.10 or later. There is no database, build step, or JavaScript runtime requirement for serving the site.

```sh
python -m venv .venv
source .venv/bin/activate
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Open <http://127.0.0.1:9001>. The minimum installation is also `pip install flask` followed by `python app.py`. `HOST` and `PORT` can override the local bind address and port. Debug mode is off.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Discover: animated astrolabe, film card, the laboratory (connect → predict → reveal, 2D/3D), discovery notebook and the off-circle challenge |
| `/story` | Presenting route: live hero figure, the statement, Rectangle Bridge, the narrated film, familiar shapes, and chords → sine addition (links to `/proof` and `/#condition` rather than repeating them) |
| `/playground` | Draggable SVG sandbox, all-point unlock, lengths, angles, presets, randomise and reset |
| `/proof` | Two stations (angle lens, similar-triangle cutouts), then the seven-step proof; every step is in the HTML, so it reads without JavaScript and prints in full |
| `/quiz` | Practice: six quick problems with fresh numbers, eight reasoning checks, and the formula-hidden final challenge with its own figure |
| `/cheatsheet` | A single A4 memory card with the statement, figure, proof and three memory hooks |

Each topic lives on exactly one page. Motion is always on (a system-wide “reduce motion” setting is still respected). Dark and light themes follow the system preference until a manual choice is saved. Touch and mouse use Pointer Events. Tab to a vertex, then use arrow keys; Shift makes larger moves. The 44 px targets adapt to the SVG’s actual displayed scale. A service worker caches all six pages and local assets after the first successful visit. Offline mode requires HTTPS or localhost; wait for the initial cache to finish before disconnecting. All mathematics uses readable Unicode. The site has no CDN or external script dependency; fonts are self-hosted WOFF2 subsets in `static/fonts/` (SIL Open Font License).

## Deploy with Gunicorn

```sh
pip install -r requirements.txt
gunicorn --bind 0.0.0.0:8000 --workers 2 app:app
```

Place Gunicorn behind your platform’s HTTPS reverse proxy. For platforms supplying a port:

```sh
gunicorn --bind "0.0.0.0:${PORT:-8000}" --workers 2 app:app
```

This is a Python application, so GitHub Pages cannot serve the Flask routes directly. The public repository contains the runnable application; choose a Python-capable host for a live deployment. Bump `VERSION` in `static/sw.js` when changing cached routes or assets.

## Project tree

```text
app.py
requirements.txt
package.json
playwright.config.mjs
README.md
SELF_REVIEW.md
templates/
  base.html
  macros.html
  museum.html
  home.html
  area_story.html
  video_story.html
  playground.html
  proof.html
  quiz.html
  cheatsheet.html
static/
  favicon.svg
  sw.js
  css/style.css
  fonts/  (Fraunces, Inter, JetBrains Mono · woff2)
  js/app.js
  js/geometry.js
  js/museum.js     (Discover: lab, 3D view, notebook, off-circle challenge)
  js/stations.js   (angle lens, cutouts, chord and wave stations)
  js/practice.js   (reasoning checks and the final challenge)
  media/ptolemy-explainer.mp4
  media/ptolemy-en.vtt
  media/ptolemy-poster.jpg
scripts/
  render_explainer.py   (the film)
  render_audio.py       (narration, score, mix)
  fonts/                (static fonts for the renderer)
  audio/narration/      (cached ElevenLabs clips)
tests/
  geometry.test.mjs
  test_app.py
  browser.spec.mjs
```

`geometry.js` contains pure geometry functions and the SVG diagram controller. `app.js` connects controls, proof steps, quiz generation, theme and offline caching. All lengths and products come from actual coordinates at full precision. Lengths are displayed to three decimals; products to four to make the live equality clear. The residual uses scientific notation with a threshold of 10⁻⁹. The MP4 and poster are included locally. The site uses SVG and CSS for all of its interactive geometry.

## Mathematical care

The vertices retain their identities and boundary order during constrained moves and circle restoration. Near-coincident vertices are rejected. K is computed using AK/AC = AB·CD/(BD·AC), the value uniquely determined by the copied-angle construction; randomized tests independently check the copied and same-segment angles and both similarity products. The proof introduces K through the geometric ray construction, rather than assuming the desired identity.

The second angle comparison **subtracts equal angles from ∠ABC**. That works regardless of the order of BK and BD, unlike assuming an interior angle can always be added. Similarity correspondences are exactly △ABK ∼ △DBC and △ABD ∼ △KBC. K lies strictly inside AC for every convex cyclic quadrilateral.

The equality converse is stated for four distinct, noncollinear points in boundary order. Some collinear arrangements also satisfy equality, so the general inequality is not described as having only cyclic equality cases. The sine-addition construction proves the acute-angle case and explicitly names the usual extension to general angles.

The equilateral-triangle quiz uses cyclic order **A, B, P, C**; the common side length cancels to give PA = PB + PC.

## Verification

The first two commands need no extra packages beyond Flask. The numerical test needs Node.js 18 or later.

```sh
python -m unittest discover -s tests -p 'test_*.py'
node tests/geometry.test.mjs
```

The seeded JavaScript test checks 10,000 cyclic identities, 10,000 off-circle inequalities, both similarity products, the angle correspondences, K inside AC, and the three shape presets. It is deterministic.

Optional browser and accessibility tests:

```sh
npm install
npx playwright install --with-deps chromium
npm run test:browser
```

Activate the Python environment first, or set `PYTHON` to its Python executable. Browser checks cover all routes at 360 px and desktop widths, both themes, keyboard and touch, live proof controls, hints, score, offline navigation, and axe WCAG A/AA rules. Automated accessibility checks are useful evidence; manual assistive-technology review is still worthwhile.

## Six-minute presentation — Abinaav K & Annamalai M

Presented by **Abinaav K** and **Annamalai M**.

| Time | Speaker | Say / do |
| --- | --- | --- |
| 0:00–0:40 | Abinaav K | Open `/story`. “Drag any corner. The shape changes, but these two products stay equal.” Drag A slowly, then invite a judge to drag B. |
| 0:40–1:15 | Annamalai M | Scroll to **The idea**. Define a cyclic quadrilateral and a diagonal. Point to the colours: blue AC and purple BD, teal AB & CD, amber AD & BC. “Diagonals together equal opposite sides, cross-paired.” |
| 1:15–1:45 | Abinaav K | Open `/#condition`, switch on “Unlock D”, tap “Move D and compare”, drag D inward. “The gap opens: equality needs the circle.” Switch it off to restore equality. |
| 1:45–2:15 | Annamalai M | Back on `/story`, **Something familiar**: square, then rectangle. “Both diagonals are d, so d² = a² + b². You already knew a special case.” |
| 2:15–2:50 | Abinaav K | Open `/proof`, steps 1–3. “Copy ∠DBC at B; the ray meets AC at K. ∠BAK = ∠BDC: same arc BC.” |
| 2:50–3:25 | Annamalai M | Step 4. “AA gives △ABK ∼ △DBC, so AK·BD = AB·CD.” |
| 3:25–4:05 | Abinaav K | Steps 5–6. “Subtract equal angles at B: △ABD ∼ △KBC, so KC·BD = AD·BC.” |
| 4:05–4:35 | Annamalai M | Step 7. “Add: (AK + KC)·BD = AB·CD + AD·BC, and AK + KC = AC. Q.E.D.” |
| 4:35–5:10 | Abinaav K | `/story`, **A bigger picture**: the sine addition formula from four chords. |
| 5:10–5:40 | Annamalai M | Open `/quiz`, answer the rectangle question, then show a hint on another. |
| 5:40–6:00 | Both | Open `/cheatsheet`. “Remember the circle.” “Pair opposite sides.” “One clever cut, two similarities, one theorem.” |

## Animation and precision upgrade

The story page (`/story`) includes **The Rectangle Bridge**, a three-step area model. Teal and amber rectangles represent AB·CD and AD·BC. They reshape without changing area to share height BD; the similar-triangle proof identifies the widths as AK and KC. Joining those widths gives AC and makes the full area AC·BD. The model follows every drag and explicitly distinguishes this interpretation from a dissection of the original quadrilateral.

An original **one-minute, 1920 × 1080, 30 fps H.264 MP4** sits below the model. It is narrated (ElevenLabs voice) over an original score, with on-screen explanations, English captions, a transcript, five chapter buttons (Balance · The cut · Similar triangles · Rectangle Bridge · Q.E.D.), playback speed and a download link. It walks through the full argument: the live balance, copying ∠DBC to find K, both AA similarities and their products, the Rectangle Bridge, the final addition and the Pythagoras special case. Native controls provide pause, seek, fullscreen and captions. Video plays only when requested. The pages, poster and captions are cached offline; the MP4 streams separately and can be downloaded for offline viewing. The service worker leaves byte-range video requests to the browser.

The playground adds exact angle entry (0.01°), coordinates, optional 5° snapping, 4/6/8 product decimals, Alt + arrow fine movement (0.1° on the circle), and undo/redo. Cyclic dragging clamps a vertex between its neighbours instead of changing vertex labels. Unlocking permits arbitrary labelled arrangements; relocking restores boundary order. Selecting a preset also relocks the points.

Entrance sequences, scroll reveals, button feedback, shape morphs and the live rectangle transformation use eased transitions. Motion is always on; only a system-wide “reduce motion” setting turns decorative animation off. The video remains under explicit playback control.

### Regenerate the film

The checked-in MP4 requires no rendering dependencies to serve. To recreate it:

```sh
pip install pillow            # plus imageio-ffmpeg, or any ffmpeg on PATH
python scripts/render_explainer.py            # ~2 minutes with 4 workers
python scripts/render_explainer.py --preview 16 27 46.5   # PNG stills only
```

Add the soundtrack afterwards:

```sh
export ELEVENLABS_API_KEY=…        # or put the key in ~/.elevenlabs_key
python scripts/render_audio.py      # narration (cached in scripts/audio/narration/), score, mix, mux
python scripts/render_audio.py --music-only
```

Narration clips are cached by their text, so re-renders spend no credits unless a line in `SPOKEN` changes; the whole script is about 650 characters. The score is synthesised with numpy (no samples), ducks under the voice, and the mix is normalised to −16 LUFS. The video stream is copied, never re-encoded. Keep `ptolemy-en.vtt` in step with `SPOKEN`.

The renderer bundles its own fonts in `scripts/fonts/` (`PTOLEMY_FONT_DIR` overrides). Each frame is drawn at 2× and downsampled for anti-aliasing; every length, product and K comes from exact coordinates. It writes the MP4 and poster to `static/media/`. No external imagery or music is used.


## Specification upgrade: mathematical and interaction details

- The 3D observatory uses an orthographic projection of one flat circle. Rotate, tilt, zoom and pan affect the view only; all lengths come from the original planar coordinates. Vertices can be moved in either view by pointer or arrow keys. Top view and camera reset are available.
- The shared shape follows visitors between Discover, the playground and the proof through session storage. Camera controls retain it. Only cyclic shapes are carried into the proof.
- The laboratory withholds the product totals until a prediction. Notebook trials, predictions and reflection stay in local browser storage; no account or server database is involved. Download trials as JSON. Records can be cleared.
- The condition test unlocks D while retaining strict convexity, distinct points and boundary order. Restoring the circle preserves point identities. The general all-point playground remains available for broader inequality experiments.
- Exact examples: the 3×4 cm rectangle has products 25 = 9 + 16 cm². The non-rectangular template has AB=7, BC=24, CD=20, DA=15, AC=25 and BD=20 cm.
- AB/CD are teal; AD/BC amber; AC blue dashed; BD purple dashed. BK is neutral and K is the chosen point on AC. Equal-angle pairs use single/double arcs as well as written correspondences.
- The final challenge hides equations, introduces K on request, offers four progressive hints and reviews four explanation elements. Its text checks are deliberately described as limited: they cannot recognise every valid wording. Compare the worked reasoning to assess an alternative explanation.
- Measurements on physical drawings require tolerance. The chord and wave stations on `/story` are labelled as history and analogy, not as consequences of the theorem.

Verification and limits are recorded in [SELF_REVIEW.md](SELF_REVIEW.md). No live host has been configured. The public repository and source archive contain the full runnable site, including the film.


### Automatic demonstrations

The angle viewpoints, similarity cutout, Rectangle Bridge steps, familiar shapes,
chord and circle-to-wave diagrams now run automatically while visible. Each has
its own play/pause button. Pointer input, keyboard focus and manual controls pause
that demonstration; press its Auto button to resume. The system reduced-motion
preference disables automatic playback. Hidden tabs and offscreen demonstrations
pause their clocks, and automatic readouts do not repeatedly announce to screen
readers. The familiar-shape Speed setting controls the shape cycle as well as its
transition. Similarity rotation uses the triangle centroid so every rotation
stays within the figure, including at the maximum scale.

Discover's notebook and condition headings match checkpoints 03 and 04. Geometry
equality badges align with the numeric readings in a separate grid row.

### Film & Story: Ptolemy’s life and legacy

The page now closes with a large biography heading, a circular historical portrait and a four-part timeline, followed by four illustrated cards about the Almagest, Geography, Harmonics and Optics. Source links and the public-domain portrait credit appear on the page. The engraving is explicitly described as a later artist’s impression. The original card illustrations are conceptual, rather than reproductions of historical artefacts. These sections support both themes, reduced motion and offline use.


### Visual memory card

The memory card at `/cheatsheet` uses a lime, lavender and white theme inspired by the supplied visual references, with bold type, rounded panels and a visual equation. Three identical cyclic quadrilaterals isolate the diagonals, the first opposite pair and the second opposite pair, with their products directly below. The caption “One cross. Two pairs. Perfect balance.” reinforces the picture. An exactly proportional 7–24 cm rectangle gives a 25 cm diagonal, while a K construction and two similarity equations explain the proof. The presenters, event details and website QR remain.

The card uses local fonts and SVG geometry, remains readable without JavaScript, works offline and adapts to narrow phones. Print / save PDF exports a complete single-page A4 layout with dedicated print colours and spacing.


### Clear prediction feedback

Discover keeps the four mission points and removes the depth selector. Step 2 asks which relationship always holds on a circle; a themed, keyboard-accessible popup gives a correct/incorrect verdict, explains the answer and displays the current product totals. Step 3 has an explicit “totals agree / totals differ” prediction, an optional reason, and a check-and-record action. The popup grades that trial using unrounded values (10⁻⁹ cm² tolerance), distinguishes on-circle equality from the off-circle shortfall, and saves the verdict with the measurements. Free-text reasons are retained as notes, not automatically graded. Escape, the close control and Keep exploring dismiss the popup; the next-step link leads to the relevant station. The animation respects reduced motion, and the feedback works offline after the initial cache.

## Reuse

TODO: Confirm whether this project is intended for reuse and choose a project license. Existing dependency/font/vendor notices keep their own terms; they do not license this entire repository.
