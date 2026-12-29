// Narration cards, the arrival scene at station 2, and the quiz link.
import * as THREE from 'three';
import { ARRIVAL, CHAPTERS, KAHOOT_LINK, PANELS } from './content.js';

const $ = (s) => document.querySelector(s);
const linkReady = /^https?:\/\//.test(KAHOOT_LINK);

export function openQuiz() {
  if (linkReady) window.open(KAHOOT_LINK, '_blank', 'noopener');
  else alert('The quiz link has not been added yet: [KAHOOT_LINK]');
}

export function createStory({ reveal, beam, glow, renderer }) {
  let station = -1, elapsed = 0, step = -1, playing = false, arrived = false, dismissed = false;

  function card(tag, text) {
    $('#story-tag').textContent = tag;
    $('#story-text').textContent = text;
    $('#story').hidden = dismissed;
    $('#story').classList.remove('in'); void $('#story').offsetWidth; $('#story').classList.add('in');
  }

  // p goes 0 → 1 while she materialises, from the floor up
  const show = (p) => {
    reveal.value = p >= 1 ? 3 : p <= 0 ? -1 : THREE.MathUtils.lerp(0, 1.45, p);
    beam.set(Math.min(1, p * 3));
    glow.intensity = 2.2 * THREE.MathUtils.clamp(p * 2, 0, 1);
  };

  function play() { elapsed = 0; step = -1; playing = true; arrived = false; show(0); }

  $('#story-close').onclick = () => { dismissed = true; $('#story').hidden = true; $('#story-open').hidden = false; };
  $('#story-open').onclick = () => { dismissed = false; $('#story').hidden = false; $('#story-open').hidden = true; };
  $('#story-replay').onclick = play;
  $('#story-skip').onclick = () => { elapsed = ARRIVAL[ARRIVAL.length - 1][0]; };
  $('#story-quiz').onclick = openQuiz;
  show(0);

  const bright = renderer.toneMappingExposure;
  return {
    leave() {
      $('#story').hidden = true;
      if (playing) { playing = false; arrived = true; show(1); }
      station = -1;
    },
    shot({ title, text }) {
      station = -1; arrived = false; playing = false; show(0);
      $('#story-replay').hidden = $('#story-skip').hidden = $('#story-quiz').hidden = true;
      card(title, text);
    },
    // At a wall card the card itself tells the story; phones also get it as readable text.
    read(title) {
      station = -1;
      $('#story-replay').hidden = $('#story-skip').hidden = true;
      $('#story-quiz').hidden = title !== 'Take the quiz' && title !== 'QR code';
      if (innerWidth < 700) card(title, PANELS[title]);
      else if (!$('#story-quiz').hidden) card('Your turn', 'Ready when you are.');
    },
    enter(i) {
      if (i === station) return;
      station = i;
      $('#story-open').hidden = !dismissed;
      $('#story-replay').hidden = $('#story-skip').hidden = i !== 1;
      $('#story-quiz').hidden = i !== 5;
      if (i === 1) {
        if (arrived) { const last = ARRIVAL[ARRIVAL.length - 1]; show(1); card(last[1], last[2]); }
        else play();
      } else card(CHAPTERS[i].tag, CHAPTERS[i].text);
    },
    update(dt) {
      // the lights go down while she arrives, so the hologram glows
      const dim = station === 1 && !(playing && step < 2);
      renderer.toneMappingExposure = THREE.MathUtils.damp(renderer.toneMappingExposure, dim ? bright * 0.55 : bright, 1.6, dt);
      if (!playing) return;
      elapsed += dt;
      let next = step;
      while (next + 1 < ARRIVAL.length && ARRIVAL[next + 1][0] <= elapsed) next++;
      if (next !== step) { step = next; card(ARRIVAL[step][1], ARRIVAL[step][2]); $('#story-skip').hidden = ARRIVAL[step][3] === 'here'; }
      const arriveAt = ARRIVAL.find((a) => a[3] === 'arrive')[0];
      show((elapsed - arriveAt) / 4.5);
      if (step === ARRIVAL.length - 1) { playing = false; arrived = true; show(1); }
    },
  };
}
