<div align="center">

# Families Without Borders, 2050

**One empty chair. Then she appears.**

A 3D exhibition you walk through in the browser: from a grandmother's birthday in Tunisia to her granddaughter's flat in Paris, and back again as a hologram.

[![Open the exhibition](https://img.shields.io/badge/Open_the_exhibition-a94f2d?style=for-the-badge)](https://emna-benothman.github.io/families-without-borders/)

![Three.js](https://img.shields.io/badge/Three.js-0.170-000000?logo=threedotjs&logoColor=white)
![Blender](https://img.shields.io/badge/Models-Blender-E87D0D?logo=blender&logoColor=white)
![MQTT](https://img.shields.io/badge/Phone_remote-MQTT-333333?logo=mqtt&logoColor=white)
![No build step](https://img.shields.io/badge/Build_step-none-2f8f6b)

<img src="docs/reunion.png" width="860" alt="The family at the birthday table with the granddaughter as a hologram">

</div>

## The story

It is Grandma's birthday, and one chair is empty. The tour follows that chair through a Tunisian home, across the Mediterranean, into a fictional 2050 where a small device lets someone far away sit at the table. It ends with a quiz: what would you do?

| The empty chair | Paris, 2050 |
| :---: | :---: |
| <img src="docs/chair.png" alt="Grandma at the birthday table"> | <img src="docs/paris.png" alt="The granddaughter in Paris with her family as holograms"> |
| **A scene before every card** | **Inside the device** |
| <img src="docs/scene.png" alt="A mother on a video call with her daughter"> | <img src="docs/device.png" alt="The hologram device split into labelled parts"> |

## Features

- **Guided tour** with a cinematic camera, or **free exploration** on foot
- **Holograms** drawn with custom shaders, with a lights-out arrival
- **Globe flight** from Tunisia to France, and a Paris flat facing the Eiffel Tower
- **Interactive quiz** with two dilemmas and three questions
- **Your phone as the remote:** scan a QR code, no app needed
- **Presenter mode** for six phones: each one shows its owner when to speak and what to say

<div align="center"><img src="docs/phone.png" width="260" alt="The phone remote showing a speaker's line"></div>

## Run it locally

You need Python 3 and an internet connection (libraries and fonts load from a CDN).

```bash
git clone https://github.com/emna-benothman/families-without-borders.git
cd families-without-borders
python -m http.server 8050
```

Open <http://localhost:8050>. Opening `index.html` straight from disk will not work.

| Control | Action |
| --- | --- |
| `←` `→` or Back / Next | Move through the tour |
| `F` | Full screen |
| `W` `A` `S` `D` and mouse | Walk in free exploration |
| `📱` | Connect phones |

## Under the hood

| Part | Files |
| --- | --- |
| Story text and presenter script | `js/content.js`, `js/script.js` |
| The Tunisian home and family scenes | `js/house.js`, `decor.js`, `materials.js`, `scenes.js`, `pictures.js` |
| Globe and Paris | `js/abroad.js`, `paris.js`, `rig.js` |
| Camera tour | `js/nav.js`, `prologue.js`, `story.js` |
| Holograms and effects | `js/holo.js`, `effects.js`, `explode.js` |
| Quiz and phones | `js/quiz.js`, `remote.js`, `remote.html`, `sfx.js` |
| 3D models and source files | `models/`, `source/` |

Built with Three.js, Blender, an MQTT relay, Web Audio and GitHub Pages. Earth imagery from NASA Blue Marble; borders from Natural Earth.

## Team

Emna Ben Othman · Farah Smaoui · Yassine Khelil · Aziz Harrath · Nourhene Khaloui · Siwar Lammouchi

An English course project. We are not Blender experts, and it shows in exactly one hug.
