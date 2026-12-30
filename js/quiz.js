// The end-of-exhibition game: two dilemmas, four quick questions and a score.
import { sfx } from './sfx.js';

const STEPS = [
  { tag: 'Dilemma 1 · Today, in 2026', q: 'Now imagine it is you. You are a student in Montreal. Your grandmother in Tunisia is celebrating her birthday tonight, but you have an important exam. What do you do?', options: [
    ['Fly home and miss the exam', 'The ticket is too expensive, and missing the exam means repeating the whole course.'],
    ['Join by video call', 'Dinner is at 8 pm in Tunis, which is 2 pm in Montreal. You are in your exam, so you miss it.'],
    ['Send a gift and visit later', 'The gift arrives, but she asks, “When will I see you?” You don’t know.']] },
  { tag: 'Dilemma 2 · Imagine it is 2050', q: 'Same birthday, same 2 pm exam. But now your family has a virtual home with holograms. What do you do?', options: [
    ['Leave a 3D message for the cake', 'Your hologram message appears as she cuts the cake. She smiles and saves it.'],
    ['Join for the cake after your exam', 'It is late in Tunis, but they waited with the cake. You appear in your chair and sing.'],
    ['Ask to start dinner an hour earlier', 'Dinner moves to 7 pm, 1 pm for you. You sit with everyone, then go to your exam.']] },
  { tag: 'Question 1 of 4', q: 'In our 2050 idea, what scans a person so they can appear as a hologram?', answer: 0, why: 'One small device on the table does it.', options: [['The device on the table'], ['Cameras in every corner'], ['Only their phone'], ['A flying drone']] },
  { tag: 'Question 2 of 4', q: 'It is winter. Dinner starts at 8 pm in Tunis. What time is it in Montreal?', answer: 1, why: 'Montreal is six hours behind Tunis in winter.', options: [['8 pm'], ['2 pm'], ['5 pm'], ['Midnight']] },
  { tag: 'Question 3 of 4', q: 'Which of these can a hologram NOT do?', answer: 2, why: 'A hologram cannot touch anyone.', options: [['Talk with the family'], ['Laugh at a joke'], ['Hug Grandma'], ['Sit at the table']] },
  { tag: 'Question 4 of 4', q: 'Which rule helps protect the family’s privacy?', answer: 3, why: 'Nothing is recorded unless the family agrees.', options: [['Microphones are always on'], ['Videos are shared with advertisers'], ['The system cannot be switched off'], ['No recording without permission']] },
];
const QUESTIONS = STEPS.filter((s) => s.answer !== undefined).length;
const SHAPES = ['▲', '◆', '●', '■'], SECONDS = 25;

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
    if (left > 0) { if (left <= 5) sfx.tick(); return; }
    clearInterval(timer);
    if (s.answer !== undefined) reveal(-1);                 // dilemmas wait: there is no wrong choice
    else { clock.firstChild.textContent = '✋'; note.textContent = 'Time’s up! Pick the one you would choose.'; }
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
