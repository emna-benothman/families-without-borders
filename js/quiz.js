// The end-of-exhibition game: two dilemmas, four quick questions and a score.
import { sfx } from './sfx.js';

const STEPS = [
  { tag: 'Dilemma · 2026', q: 'Grandma’s birthday in Tunisia. Your exam in Montreal. You…', options: [
    ['Fly home', 'Too expensive, and you repeat the course.'],
    ['Video call', '8 pm in Tunis is 2 pm in Montreal. You’re in your exam.'],
    ['Send a surprise', '“When will I see you?” You don’t know.']] },
  { tag: 'Dilemma · 2050', q: 'Same birthday, same exam. Now you…', options: [
    ['Leave a 3D message', 'It appears as she cuts the cake. She smiles, and saves it.'],
    ['Join for 10 minutes', 'You sing with everyone, then run to your exam.'],
    ['Move the dinner', 'Everyone waits for you. You sit together all evening.']] },
  { tag: 'Question 1 of 4', q: 'What scans her movements?', answer: 0, why: 'One device on the table.', options: [['The table device'], ['Cameras in corners'], ['Her phone'], ['A drone']] },
  { tag: 'Question 2 of 4', q: 'Dinner is at 8 pm in Tunis. In Montreal it is…', answer: 1, why: 'Six hours earlier in winter.', options: [['8 pm'], ['2 pm'], ['5 pm'], ['Midnight']] },
  { tag: 'Question 3 of 4', q: 'What can a hologram not do?', answer: 2, why: 'Touch stays out of reach.', options: [['Talk'], ['Laugh'], ['Hug Grandma'], ['Take a seat']] },
  { tag: 'Question 4 of 4', q: 'Which one protects the family?', answer: 3, why: 'Consent comes first.', options: [['Always-on microphones'], ['Sharing with advertisers'], ['No off switch'], ['No recording without consent']] },
];
const QUESTIONS = STEPS.filter((s) => s.answer !== undefined).length;
const SHAPES = ['▲', '◆', '●', '■'], SECONDS = 10;

const el = (tag, className, ...children) => { const e = document.createElement(tag); e.className = className; e.append(...children); return e; };
const button = (className, onclick, ...children) => Object.assign(el('button', className, ...children), { type: 'button', onclick });
let dialog, step = 0, score = 0, timer = 0;

function frame(...body) {
  const bar = el('div', 'q-progress', ...STEPS.map((_, i) => el('i', i < step ? 'done' : i === step ? 'now' : '')));
  dialog.replaceChildren(button('q-close', () => dialog.close(), '×'), bar, el('div', 'q-body', ...body));
}

function ask() {
  clearInterval(timer);
  if (step === STEPS.length) return finish();
  const s = STEPS[step], clock = el('div', 'q-clock', el('b', '', String(SECONDS)));
  const note = el('p', 'q-note'), next = button('q-next', () => { sfx.whoosh(); step++; ask(); }, step === STEPS.length - 1 ? 'See my score →' : 'Next →');
  next.hidden = true;
  const tiles = s.options.map(([label], i) => button(`q-tile c${i}`, () => reveal(i), el('span', 'q-shape', SHAPES[i]), el('span', '', label)));
  const reveal = (pick) => {
    if (!next.hidden) return;
    if (s.answer === undefined) sfx.click(); else if (pick === s.answer) sfx.right(); else sfx.wrong();
    clearInterval(timer); clock.classList.add('off'); next.hidden = false;
    tiles.forEach((t, i) => { t.disabled = true; t.classList.toggle('dim', i !== (s.answer ?? pick)); t.classList.toggle('picked', i === pick); });
    if (s.answer === undefined) note.textContent = s.options[pick][1];
    else {
      const right = pick === s.answer;
      if (right) score++;
      note.textContent = `${right ? '✓ Correct!' : pick < 0 ? 'Time’s up!' : '✗ Not quite.'} ${s.why}`;
      note.classList.add(right ? 'good' : 'bad');
    }
    next.focus();
  };
  frame(el('small', '', s.tag), el('h2', '', s.q), clock, el('div', `q-grid n${tiles.length}`, ...tiles), note, next);
  let left = SECONDS;
  timer = setInterval(() => {
    left--; clock.firstChild.textContent = left; clock.style.setProperty('--left', left / SECONDS);
    if (left > 0) { if (left <= 3) sfx.tick(); return; }
    clearInterval(timer);
    if (s.answer !== undefined) reveal(-1);                 // dilemmas wait: there is no wrong choice
    else clock.firstChild.textContent = '✋';
  }, 1000);
}

function finish() {
  sfx.fanfare();
  const stars = el('div', 'q-confetti', ...Array.from({ length: 60 }, (_, i) => {
    const bit = el('i', `c${i % 4}`); bit.style.cssText = `left:${(i * 37) % 100}%;animation-delay:${(i % 12) / 8}s`; return bit;
  }));
  frame(stars, el('small', '', 'Your score'), el('div', 'q-score', `${score} / ${QUESTIONS}`),
    el('h2', '', score === QUESTIONS ? 'Perfect!' : score > 1 ? 'Well done!' : 'Take another tour!'),
    el('p', 'q-note', 'Technology can bring you closer. It doesn’t replace going home.'),
    button('q-next', () => { step = score = 0; ask(); }, 'Play again'));
}

export function openQuiz() {
  if (!dialog) {
    dialog = Object.assign(el('dialog', ''), { id: 'quiz' });
    dialog.addEventListener('keydown', (e) => e.stopPropagation());       // arrows must not move the tour underneath
    dialog.addEventListener('close', () => clearInterval(timer));
    document.body.append(dialog);
  }
  if (dialog.open) return;
  document.exitPointerLock?.();
  step = score = 0; dialog.showModal(); ask();
}
