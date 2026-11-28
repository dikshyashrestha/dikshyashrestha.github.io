# Notes for Claude Code

Static personal portfolio for Dikshya Shrestha, hosted on GitHub Pages from `main` (repo `dikshyashrestha/dikshyashrestha.github.io`, live at https://dikshyashrestha.github.io). No framework and no build step: plain HTML, CSS and vanilla JS. Pushing to `main` deploys.

## Files

- `index.html` — home: nav, "hi, I'm Dikshya." heading, intro, featured project card (Life Expectancy), social links, sea scene, footer.
- `demo.html` + `demo.js` — "Same person?" face verification demo. Runs `models/face_triplet_semihard_fp16.onnx` in the browser with onnxruntime-web 1.30.0 from jsDelivr (wasm, single thread). Model: semi-hard triplet loss, View 2 run 4 from `dikshyashrestha/facemetric-ml` (held-out folds 7–8, 88.3%), exported with flip-averaging and L2-normalisation built in, stored as fp16 (scores within 0.001 of fp32). Preprocessing: the visible square crop → 112×112 RGB → (pixel − 127.5) / 128, NCHW. Cosine similarity; threshold 0.435. Photos never leave the browser. The original `.pt` checkpoint is not in this repo.
- `work.html` — work: "Things I've made." with a character-art jellyfish, project list + preview panel, "Where I've been" (experience), "Tools in my kit", the same sea scene, footer.
- `style.css` — shared styles and all CSS keyframes (crab walk/wave timeline, float, bubbles rise, sparkle, spawn `asm` / dissolve `dis`).
- `art.js` — data only: `window.ART` (character-art frames) and `window.PROJECTS` (work-page project content; optional `demo` and `code` URLs show links under the preview).
- `app.js` — all behaviour, in five sections: (1) frame shimmer, (2) sparkle trail, (3) pause button, (4) project picker, (5) click-to-spawn creatures + shark.
- Most layout is inline `style="…"` on elements (the pages were exported from a design canvas). Keep that pattern when editing.

## Visual style (keep this consistent)

- Off-white ground `#fdfcf8`, ink/accent indigo `#4a40d8`, softer `#8f88ec` / `#b3aef2`, dark `#2c2399`, muted text `#5b55a8`.
- Fonts (Google Fonts): Pixelify Sans (headings), Figtree (body), IBM Plex Mono (character art, labels).
- **Character art**: every creature is a silhouette made of many tiny characters (`@#%&*` dense, `*+=x%` mid, `:.+~` light, spaces for eyes/smiles), IBM Plex Mono 500 at ~5–8px with line-height equal to font-size, colour `#4a40d8`. Each creature has 3–4 frames that differ in both shape (tails, tentacles, legs) and random glyph choice; cycling them is the "shimmer". Frames were generated with a Python/PIL script that draws a silhouette and samples it on a 6×10 px cell grid. New creatures must use the same method and glyph sets.

## `window.ART` keys

- `CRAB.walk` (3 frames), `CRAB.wave` (3 frames, claw raised; played ping-pong) — the crab family.
- `STAR`, `SEAH` (seahorse), `WEED` — 3 frames each. `FR` — work-page jellyfish, 4 frames.
- `SP` — spawnable creatures, 4 frames each: `fish`, `octo`, `puff`, `puffBig` (inflated, same grid as `puff`), `turtle`, `sword`, `shark`, plus `sharkBite` (2 frames, open jaw, same grid as `shark`).

Elements with `data-art="walk|wave|star|seahorse|weed|jelly"` get their text swapped every 260 ms by `app.js`.

## Sea scene

A 1440×330 px stage centred inside a full-width band (`margin-left: -720px` trick), so narrow screens crop to the middle. Crab family timeline: one 20 s CSS loop — `.walk` moves the group, `.pw` / `.pv` cross-fade mamma's walking and waving poses (she waves from ~40% to ~62% of the loop). The baby crab is the walk frames at 5 px.

## Click-to-spawn creatures (`app.js` section 5)

- Clicks on `#page` that are not inside `a, button, input, textarea, select, label, summary, nav, footer, canvas, [role=button], [data-nospawn]` count.
- Order: fish → octopus → puffer → turtle → swordfish → shark (`ORDER`, counter `cyc`).
- State machine `mode`: `idle` (spawning) → `hunt` (shark chases nearest creature; others flee; spawning disabled) → `exit` (shark swims off the nearer edge) → shark removed, `cyc = 0`, back to `idle`.
- Creatures are DOM `<pre class="cr">` elements in the `#fx` overlay (`pointer-events: none`), moved by one requestAnimationFrame loop that only runs while creatures or particles exist. Per-species settings live in `SPEC`.
- Spawn: tiny characters fly in plus the `.asm` CSS animation. Eaten: `.dis` animation plus a burst of the creature's own glyphs and bubbles (`addBit`).
- Pause button pauses the loop and spawning; `prefers-reduced-motion` keeps creatures still and makes the shark clear them with a fade.

## Content

From Dikshya's resume: Clark University M.S. Data Analytics (expected May 2027), TA at Clark, Data Analyst at Waterflow Technology, Business Analyst at Teksewa Nepal, Web Developer at AGI Infotech Nepal, B.Sc. (Hons) Computing at Islington College. Public contact on the site: LinkedIn and dikshrestha@clarku.edu. Do not add her phone number. Face Verification on LFW is a team project with Aakash Balyan and Apurba Thapaliya; Dikshya built the Siamese pipeline and the final comparison. Other project images and GitHub links are still to come.
