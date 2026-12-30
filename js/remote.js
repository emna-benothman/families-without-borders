// Screen side of the phone remote: show a QR code, then press Next / Back when the phone says so.
// PeerJS introduces the two devices; after that only the button presses travel between them.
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
      c.on('open', () => { status.textContent = 'Phone connected ✓'; dialog.close(); report(); });
      c.on('data', (cmd) => {
        if (cmd !== 'next' && cmd !== 'back') return;
        if (document.querySelector('#quiz[open]')) return;
        if (!$('#loading').hidden) { if (!$('#enter').hidden) $('[data-start=tour]').click(); }
        else $(`#${cmd}`).click();
        report();
      });
    });
    peer.on('disconnected', () => peer.reconnect());
    peer.on('error', () => { status.textContent = 'Could not connect. Check the internet and try again.'; peer.destroy(); });
  } catch {
    status.textContent = 'Could not load the remote. Check the internet and try again.';
  }
}

// Tell the phone where the tour is.
function report() {
  setTimeout(() => phone?.open && phone.send($('#loading').hidden ? $('#station-name').textContent : 'Press Next to start'), 80);
}
