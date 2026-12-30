# Families Without Borders, 2050

Interactive 3D exhibition built with Three.js: a guided story from a birthday dinner in Tunisia to a granddaughter's flat in Paris, ending with a quiz.

Live: https://emna-benothman.github.io/families-without-borders/

## Run locally

Needs Python 3 and an internet connection (Three.js 0.170.0 loads from jsDelivr).
From inside this folder:

    python -m http.server 8050

Then open http://localhost:8050. Opening `index.html` directly from disk will not work.

## Controls

- **Guided Tour:** Next / Back buttons or the left and right arrow keys.
- **Free Exploration:** click to look (or drag), WASD or arrows to walk, Esc to free the mouse.
- **Buttons:** sound, full screen (or F), and 📱 to scan a QR code and use a phone as the remote.

## Layout

- `js/content.js`: the story text
- `js/house.js`, `decor.js`, `materials.js`: the Tunisian home
- `js/abroad.js`, `paris.js`, `rig.js`: the globe flight and the Paris apartment
- `js/prologue.js`: opening shots and the airport
- `js/nav.js`: tour and free exploration
- `js/quiz.js`, `remote.js` + `remote.html`, `sfx.js`: quiz, phone remote, sounds
- `models/`, `assets/earth/`: 3D models and Earth data (NASA Blue Marble, Natural Earth)
