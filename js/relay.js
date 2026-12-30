// Phone ↔ screen messages through a public internet relay (MQTT over a secure WebSocket).
// School Wi-Fi often stops devices from talking to each other directly; through a relay they only
// need internet, so phones can be on Wi-Fi or mobile data. Same small interface as PeerJS had.
import mqtt from 'https://cdn.jsdelivr.net/npm/mqtt@5.10.4/dist/mqtt.esm.js';

const BROKERS = ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const SILENT = 25000;                                   // no word for this long means gone

function emitter(object) {
  const handlers = {};
  object.on = (name, fn) => { (handlers[name] ??= []).push(fn); };
  object.emit = (name, ...args) => handlers[name]?.forEach((fn) => fn(...args));
  return object;
}
const dial = (url) => new Promise((resolve, reject) => {
  const client = mqtt.connect(url, { connectTimeout: 7000, reconnectPeriod: 2000, keepalive: 20 });
  const fail = () => { client.end(true); reject(new Error(url)); };
  const timer = setTimeout(fail, 8000);
  client.once('connect', () => { clearTimeout(timer); resolve(client); });
});
const read = (buffer) => { try { return JSON.parse(buffer.toString()); } catch { return null; } };

// Screen side has an id and waits for phones; phone side calls connect(id).
export class Peer {
  constructor(id) {
    emitter(this);
    this.destroyed = false;
    if (id) this.#host(id);
    else queueMicrotask(() => this.emit('open'));
  }
  reconnect() {}
  destroy() { this.destroyed = true; clearInterval(this.timer); this.client?.end(true); }

  async #host(id) {
    for (const [n, url] of BROKERS.entries()) {
      try { this.client = await dial(url); } catch { continue; }
      if (this.destroyed) return this.client.end(true);
      this.id = `${id}.${n}`;                           // the QR code tells phones which relay
      const topic = `fwb2050/${this.id}`, phones = new Map();
      const drop = (key) => { const c = phones.get(key); if (!c) return; phones.delete(key); c.open = false; c.emit('close'); };
      this.client.on('message', (_, buffer) => {
        const m = read(buffer);
        if (!m?.from) return;
        const down = (body) => this.client.publish(`${topic}/down/${m.from}`, JSON.stringify(body), { qos: 1 });
        if (m.type === 'hello') {
          drop(m.from);
          const c = emitter({ metadata: m.meta, open: true, send: (data) => down({ data }) });
          c.seen = Date.now(); phones.set(m.from, c);
          down({ type: 'welcome' });
          this.emit('connection', c); c.emit('open');
          return;
        }
        const c = phones.get(m.from);
        if (!c) return down({ type: 'unknown' });       // forgotten: ask it to say hello again
        c.seen = Date.now();
        if (m.type === 'ping') down({ type: 'pong' });
        else if (m.type === 'bye') drop(m.from);
        else c.emit('data', m.data);
      });
      this.client.subscribe(`${topic}/up`, { qos: 1 }, () => this.emit('open'));
      this.timer = setInterval(() => { for (const [key, c] of phones) if (Date.now() - c.seen > SILENT) drop(key); }, 3000);
      return;
    }
    this.emit('error', new Error('no relay reachable'));
  }

  connect(id, { metadata } = {}) {
    const key = crypto.getRandomValues(new Uint32Array(2)).join('-'), topic = `fwb2050/${id}`;
    const link = emitter({ open: false });
    let heard = 0, client;
    const up = (body) => client?.publish(`${topic}/up`, JSON.stringify({ from: key, ...body }), { qos: 1 });
    const end = () => { if (!link.open) return; link.open = false; link.emit('close'); };
    link.send = (data) => up({ data });
    dial(BROKERS[Number(id.split('.')[1]) || 0]).then((c) => {
      if (this.destroyed) return c.end(true);
      this.client = client = c;
      client.on('message', (_, buffer) => {
        const m = read(buffer);
        if (!m) return;
        heard = Date.now();
        if (m.type === 'welcome') { link.open = true; link.emit('open'); }
        else if (m.type === 'unknown') end();
        else if ('data' in m) link.emit('data', m.data);
      });
      client.subscribe(`${topic}/down/${key}`, { qos: 1 }, () => {
        up({ type: 'hello', meta: metadata });
        let tries = 0;
        this.timer = setInterval(() => {
          if (link.open) { up({ type: 'ping' }); if (Date.now() - heard > SILENT) end(); }
          else if (++tries < 6) up({ type: 'hello', meta: metadata });
          else { clearInterval(this.timer); this.emit('error', new Error('screen not answering')); }
        }, 5000);
      });
    }).catch((error) => this.emit('error', error));
    return link;
  }
}
