// Screen side of the phone remote: show a QR code, then do what the phone's buttons say.
// PeerJS introduces the two devices; after that only the button presses travel between them.
import { openQuiz } from './quiz.js';
import { TEAM, SCRIPT } from './script.js';

const $ = (s) => document.querySelector(s);
let dialog, peer, nav;
const phones = new Map();                        // connection → which of the six it is
export const follow = (tour) => { nav = tour; };

const noPhone = new Set(JSON.parse(localStorage.getItem('fwb-nophone') || '[]'));
const connected = (i) => [...phones.values()].includes(i);
const everyoneIn = () => TEAM.every((_, i) => connected(i) || noPhone.has(i));

function roster() {
  $('#roster').replaceChildren(...TEAM.map((name, i) => {
    const li = Object.assign(document.createElement('li'), { className: connected(i) ? 'in' : '' });
    li.append(`${connected(i) ? '✓' : i + 1 + '.'} ${name}${i ? '' : ' (remote)'}`);
    if (i && !connected(i)) {                       // someone without a phone: their lines go to Emna's
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: noPhone.has(i) ? 'no phone ✓' : 'no phone?' });
      b.setAttribute('aria-pressed', noPhone.has(i));
      b.onclick = () => { noPhone.delete(i) || noPhone.add(i); localStorage.setItem('fwb-nophone', JSON.stringify([...noPhone])); roster(); };
      li.append(b);
    }
    return li;
  }));
}

export async function openRemote() {
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'remote';
    dialog.innerHTML = '<h2>Team phones</h2><p id="remote-status">Preparing…</p><div id="remote-qr"></div><ul id="roster"></ul><button type="button">Close</button>';
    dialog.querySelector(':scope > button').onclick = () => dialog.close();
    document.body.append(dialog);
  }
  dialog.showModal();
  roster();
  if (peer && !peer.destroyed) return;
  const status = $('#remote-status');
  try {
    const [{ Peer }, { default: qrcode }] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm'),
      import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm'),
    ]);
    const id = `fwb2050-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`;
    peer = new Peer(id);
    peer.on('open', () => {
      const url = new URL('remote.html', location.href); url.hash = id;
      const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make();
      $('#remote-qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 12, scalable: true });
      $('#remote-qr').dataset.url = url.href;
      status.textContent = 'Scan one at a time, in the order below.';
    });
    peer.on('connection', (c) => {
      let sent = '', watch;
      c.on('open', () => {
        // a phone that was here before keeps its name; a new one gets the first free name
        const taken = new Set(phones.values());
        const wanted = c.metadata?.role;
        const free = TEAM.findIndex((_, i) => !taken.has(i) && !noPhone.has(i));
        phones.set(c, Number.isInteger(wanted) && TEAM[wanted] ? wanted : Math.max(free, 0));
        roster();
        if (everyoneIn()) dialog.close();
        watch = setInterval(() => { const now = JSON.stringify(state(phones.get(c))); if (now !== sent) { sent = now; c.send(JSON.parse(now)); } }, 300);
      });
      c.on('close', () => { clearInterval(watch); phones.delete(c); roster(); });
      c.on('data', (msg) => {
        if (Number.isInteger(msg?.role) && TEAM[msg.role]) { phones.set(c, msg.role); roster(); }
        else if (phones.get(c) === 0) run(msg);              // only the first phone drives
      });
    });
    peer.on('disconnected', () => peer.reconnect());
    peer.on('error', () => { status.textContent = 'Could not connect. Check the internet and try again.'; peer.destroy(); });
  } catch {
    status.textContent = 'Could not load the remote. Check the internet and try again.';
  }
}

// A button was pressed on the phone.
function run(cmd) {
  const quiz = $('#quiz[open]');
  $('#thanks[open]')?.close();                  // any button on the phone leaves the thank-you screen
  if (cmd === 'quiz') return openQuiz();
  if (quiz) {
    if (cmd === 'close') quiz.close();
    else if (cmd === 'onward') quiz.querySelector('.q-next:not([hidden])')?.click();
    else if (/^[0-3]$/.test(cmd)) quiz.querySelectorAll('.q-tile')[cmd]?.click();
    return;
  }
  if (cmd !== 'next' && cmd !== 'back') return;
  if (dialog?.open) return dialog.close();     // first press: everyone has scanned, hide the code
  if (!$('#loading').hidden) { if (!$('#enter').hidden) $('[data-start=tour]').click(); }
  else $(`#${cmd}`).click();
}

// Which line of the script the screen is on.
function scene() {
  if ($('#quiz[open]')) return 'quiz';
  if ($('#thanks[open]')) return 'thanks';
  if (!$('#loading').hidden || !nav) return '';
  const s = nav.current();
  return s.shot?.title ?? (s.peek && `scene: ${s.peek.title}`) ?? s.card?.title ?? (s.table ? 'table' : `station ${s.station}`);
}

// What one phone should show: who is speaking, its own next line, and the screen's controls.
function state(role) {
  const at = SCRIPT.findIndex(([key]) => key === scene());
  let speaker = at < 0 ? -1 : SCRIPT[at][1], line = at < 0 ? '' : SCRIPT[at][2], next = SCRIPT[at + 1];
  // in the quiz every press of Next has its own prompt, and the readers take turns
  const quiz = $('#quiz[open]');
  if (quiz) {
    speaker = (5 + quiz.querySelectorAll('.q-progress .done').length) % TEAM.length;
    const title = quiz.querySelector('h2')?.textContent ?? '', note = quiz.querySelector('.q-note')?.textContent ?? '';
    line = quiz.querySelector('.q-score') ? `We scored ${quiz.querySelector('.q-score').textContent}. ${note}` : note || `${title} Raise your hand!`;
    next = null;
  }
  // "You are next" only when the very next screen is really yours
  let later = null;
  if (at >= 0 && next) {
    const [, who, words] = next;
    const own = SCRIPT.slice(at + 1).find((l) => l[1] === role);
    if (who === role) later = { label: 'You are next', line: words };
    else if (role === 0 && !connected(who)) later = { label: `Next is ${TEAM[who]} (no phone)`, line: words };
    else if (own) later = { label: `Next is ${TEAM[who]}. Your part comes later`, line: own[2] };
    else later = { label: `Next is ${TEAM[who]}`, line: '' };
  }
  return { role, speaker, line, later, cover: speaker > 0 && role === 0 && !connected(speaker), ...controls() };
}

function controls() {
  const quiz = $('#quiz[open]');
  if (!quiz) return { where: $('#thanks[open]') ? 'Thank you!' : $('#loading').hidden ? $('#station-name').textContent : 'Press Next to start' };
  const next = quiz.querySelector('.q-next:not([hidden])');
  return {
    quiz: {
      title: quiz.querySelector('h2')?.textContent ?? '',
      note: quiz.querySelector('.q-note')?.textContent ?? '',
      score: quiz.querySelector('.q-score')?.textContent ?? '',
      options: [...quiz.querySelectorAll('.q-tile')].map((t) => ({ label: t.lastChild.textContent, off: t.disabled, dim: t.classList.contains('dim') })),
      next: next?.textContent ?? '',
    },
  };
}
