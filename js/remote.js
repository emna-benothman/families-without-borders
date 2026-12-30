// Screen side of the phone remote: show a QR code, then do what the phone's buttons say.
// PeerJS introduces the two devices; after that only the button presses travel between them.
import { openQuiz } from './quiz.js';

const $ = (s) => document.querySelector(s);
let dialog, peer, phone;

export async function openRemote() {
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'remote';
    dialog.innerHTML = '<h2>Phone remote</h2><p id="remote-status">Preparing…</p><div id="remote-qr"></div><button type="button">Close</button>';
    dialog.querySelector('button').onclick = () => dialog.close();
    document.body.append(dialog);
  }
  dialog.showModal();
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
      status.textContent = 'Scan this with your phone’s camera.';
    });
    peer.on('connection', (c) => {
      phone = c;
      let sent = '', watch;
      c.on('open', () => {
        status.textContent = 'Phone connected ✓'; dialog.close();
        watch = setInterval(() => { const now = JSON.stringify(state()); if (now !== sent) { sent = now; c.send(state()); } }, 300);
      });
      c.on('close', () => clearInterval(watch));
      c.on('data', run);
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
  if (!$('#loading').hidden) { if (!$('#enter').hidden) $('[data-start=tour]').click(); }
  else $(`#${cmd}`).click();
}

// What the phone should show: the tour position, or the quiz as it is on the screen.
function state() {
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
