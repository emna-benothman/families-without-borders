# Families Without Borders, 2050

Interactive 3D exhibition built with Three.js. **Status: Stage 3 (story, panels, hologram and quiz). Stage 4 testing is still to do.**

Before publishing, set `KAHOOT_LINK` in `js/content.js` and replace `[SOURCE]` and `[FIGURE + SOURCE]`.

## Run locally

Needs Python 3 and an internet connection (Three.js 0.170.0 loads from jsDelivr).
From inside this folder:

    python -m http.server 8050

Then open http://localhost:8050. Opening `index.html` directly from disk will not work.

## Controls

- **Guided Tour:** Next / Back buttons or the left and right arrow keys.
- **Free Exploration:** click to look with the mouse (or drag), WASD or arrows to walk, Esc to free the mouse. Click an object to read about it.

## Publish on GitHub Pages

Push the contents of this folder to a repository, then choose Settings → Pages → Deploy from a branch.
All paths are relative, so it also works from a sub-path. Not yet tested on Pages.

## Layout

- `js/house.js` — architecture, station viewpoints, model positions, couscous dish
- `js/decor.js`, `js/materials.js` — furnishings and painted surfaces
- `js/models.js` — loads the GLB files and seats the family
- `js/nav.js` — Guided Tour and Free Exploration
- `models/` — your GLB files
