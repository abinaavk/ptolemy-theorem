# Ptolemy — the geometry observatory

A Flask science-museum journey through Ptolemy’s theorem, for Ramanujan Day 2026, **“Prove It!” — G12-4**. Connect four pins, predict a relationship, test it in linked 2D and 3D views, then explain it through angles, similarity and the Rectangle Bridge.

The December 2 upgrade implements the supplied educational specification: seven familiar circular objects; Explorer, Understanding and Mathematician depth settings; an independent chord-angle lens and triangle cutouts; five notebook experiments; seven applied scenarios; the exact 25 cm template; eight reasoning checks and a formula-hidden final explanation.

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
| `/` | Discovery museum: object gallery, connected 2D/3D lab, predictions, experiments, angle/similarity stations, proof, applications, skill checks and reflection |
| `/story` | Animated story, Rectangle Bridge, one-minute 1080p film, written transcript and optional sine addition |
| `/playground` | Draggable SVG sandbox, all-point unlock, lengths, angles, presets, randomise and reset |
| `/proof` | Interactive proof and complete printable text |
| `/quiz` | Six challenges, random numbers, instant feedback, hints, and a score |
| `/cheatsheet` | A single A4 memory card with the statement, figure, proof and three memory hooks |

Dark and light themes follow the system preference until a manual choice is saved. Touch and mouse use Pointer Events. Tab to a vertex, then use arrow keys; Shift makes larger moves. The 44 px targets adapt to the SVG’s actual displayed scale. A service worker caches all six pages and local assets after the first successful visit. Offline mode requires HTTPS or localhost; wait for the initial cache to finish before disconnecting. All mathematics uses readable Unicode. The site has no CDN or external script dependency; fonts are self-hosted WOFF2 subsets in `static/fonts/` (SIL Open Font License).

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
  js/museum.js
  media/ptolemy-explainer.mp4
  media/ptolemy-en.vtt
  media/ptolemy-poster.jpg
tests/
  geometry.test.mjs
  test_app.py
  browser.spec.mjs
```

`geometry.js` contains pure geometry functions and the SVG diagram controller. `app.js` connects controls, proof steps, quiz generation, theme and offline caching. All lengths and products come from actual coordinates at full precision. Lengths are displayed to three decimals; products to four to make the live equality clear. The residual uses scientific notation with a threshold of 10⁻⁹. The MP4 and poster are included locally. The site uses SVG and CSS for its interactive geometry and object illustrations.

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

## Six-minute presentation — two speakers

Replace the two team-name placeholders in `templates/base.html` and `templates/cheatsheet.html` with your names before presenting. Those are the only intentional placeholders.

| Time | Speaker | Say / do |
| --- | --- | --- |
| 0:00–0:40 | Speaker 1 | Open `/`. “Drag any corner. The shape changes, but these two products stay equal.” Drag A slowly, then invite a judge to drag B. Point to the four decimals. “We’ll explain why.” |
| 0:40–1:15 | Speaker 2 | Scroll to the idea. Define a cyclic quadrilateral and a diagonal. Trace amber AC and BD, blue AB and CD, then green AD and BC. Say: “Diagonals together equal opposite sides, cross-paired.” |
| 1:15–1:45 | Speaker 1 | Toggle “Let D leave the circle.” Drag D inward. “The gap opens. Ptolemy’s inequality holds for any four points; our equality needs the circle in a nondegenerate quadrilateral.” Toggle off to restore equality. |
| 1:45–2:15 | Speaker 2 | Select square, then rectangle. “In a rectangle both diagonals are d. Opposite sides are a and b. We recover d² = a² + b². You already knew a special case.” |
| 2:15–2:50 | Speaker 1 | Move to the proof; show steps 1–3. “Draw BK with ∠ABK = ∠DBC, meeting AC at K. The ray lies inside angle ABC, so K is inside AC. Angles BAK and BDC stand on the same arc BC.” Trace the highlighted angle arcs. |
| 2:50–3:25 | Speaker 2 | Show step 4. “AA gives △ABK ∼ △DBC, with A to D, B to B, K to C. Thus AB/DB = AK/DC. Cross-multiply: AK·BD = AB·CD.” Point to the teal product. |
| 3:25–4:05 | Speaker 1 | Show steps 5–6. “Subtract the equal angles from ABC: ABD equals KBC. BDA equals BCK by the same arc BA. Thus △ABD ∼ △KBC and BD/BC = AD/KC. So KC·BD = AD·BC.” Point to the amber product. |
| 4:05–4:35 | Speaker 2 | Show step 7. “Add both results: (AK + KC)·BD = AB·CD + AD·BC. P is inside AC, so AK + KC is AC. That proves the theorem.” Trace the two coloured pieces becoming AC. |
| 4:35–5:10 | Speaker 1 | Open the trigonometry payoff. “Ptolemy used chords to build tables. A chord on a unit circle is 2 sin θ. With BD a diameter, substitute these four chord lengths into Ptolemy and divide by four.” Read the sine-addition result. |
| 5:10–5:40 | Speaker 2 | Open `/quiz`, answer the rectangle question, and demonstrate a helpful hint on another question. “The goal is to rebuild the idea, not memorise a line.” |
| 5:40–6:00 | Both | Open `/cheatsheet`. Speaker 1: “Remember the circle.” Speaker 2: “Pair opposite sides.” Both: “One clever cut, two similarities, one theorem.” Offer the printed one-page card. |

## Animation and precision upgrade

The home page now includes **The Rectangle Bridge**, a three-step area model. Blue and green rectangles represent AB·CD and AD·BC. They reshape without changing area to share height BD; the similar-triangle proof identifies the widths as AK and KC. Joining those widths gives AC and makes the full area AC·BD. The model follows every drag and explicitly distinguishes this interpretation from a dissection of the original quadrilateral.

An original **one-minute, 1920 × 1080, 30 fps H.264 MP4** sits below the model. It is narrated (ElevenLabs voice) over an original score, with on-screen explanations, English captions, a transcript, five chapter buttons (Balance · The cut · Similar triangles · Rectangle Bridge · Q.E.D.), playback speed and a download link. It walks through the full argument: the live balance, copying ∠DBC to find K, both AA similarities and their products, the Rectangle Bridge, the final addition and the Pythagoras special case. Native controls provide pause, seek, fullscreen and captions. Video plays only when requested. The pages, poster and captions are cached offline; the MP4 streams separately and can be downloaded for offline viewing. The service worker leaves byte-range video requests to the browser.

The playground adds exact angle entry (0.01°), coordinates, optional 5° snapping, 4/6/8 product decimals, Alt + arrow fine movement (0.1° on the circle), and undo/redo. Cyclic dragging clamps a vertex between its neighbours instead of changing vertex labels. Unlocking permits arbitrary labelled arrangements; relocking restores boundary order. Selecting a preset also relocks the points.

Entrance sequences, scroll reveals, button feedback, shape morphs and the live rectangle transformation use eased transitions. The Motion control pauses decorative motion and in-progress shape morphs. System reduced-motion preferences disable these animations automatically; the video remains under explicit playback control.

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

The renderer bundles its own fonts in `scripts/fonts/` (`PTOLEMY_FONT_DIR` overrides). Each frame is drawn at 2× and downsampled for anti-aliasing; every length, product and K comes from exact coordinates. It writes the MP4 and poster to `static/media/`. Keep `static/media/ptolemy-en.vtt` in step with `CAPTIONS` in the script (ten six-second cues). No external imagery or music is used.


## Specification upgrade: mathematical and interaction details

- The 3D observatory uses an orthographic projection of one flat circle. Rotate, tilt, zoom and pan affect the view only; all lengths come from the original planar coordinates. Vertices can be moved in either view by pointer or arrow keys. Top view and camera reset are available.
- The shared shape follows visitors between the museum, playground and proof through session storage. Depth settings, object changes and camera controls retain it. A non-cyclic shape does not display the cyclic proof as valid; restore the circle before continuing that proof.
- The opening withholds the product panel until a prediction. Notebook trials, predictions and reflection stay in local browser storage; no account or server database is involved. Download trials as JSON. Records can be cleared.
- The condition test unlocks D while retaining strict convexity, distinct points and boundary order. Restoring the circle preserves point identities. The general all-point playground remains available for broader inequality experiments.
- Exact examples: the 3×4 cm rectangle has products 25 = 9 + 16 cm². The non-rectangular template has AB=7, BC=24, CD=20, DA=15, AC=25 and BD=20 cm.
- AB/CD are teal; AD/BC amber; AC blue dashed; BD purple dashed. BK is neutral and K is the chosen point on AC. Equal-angle pairs use single/double arcs as well as written correspondences.
- The final challenge hides equations, introduces K on request, offers four progressive hints and reviews four explanation elements. Its text checks are deliberately described as limited: they cannot recognise every valid wording. Compare the worked reasoning to assess an alternative explanation.
- Measurements on physical drawings require tolerance. Constructed everyday scenarios are educational models. Historical chord geometry, conceptual physics connections and the space analogy are labelled separately.

Verification and limits are recorded in [SELF_REVIEW.md](SELF_REVIEW.md). No live host has been configured. The public repository and source archive contain the full runnable site, including the film.
