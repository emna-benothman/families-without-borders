// Small sound effects made in the browser, so there are no audio files to load.
let ctx, noise, muted = false;

// Browsers only allow sound after a tap or key press, so the context is made on first use.
function audio() {
  if (muted) return null;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { at = 0, dur = 0.15, type = 'sine', gain = 0.08, to = freq } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + at, osc = a.createOscillator(), vol = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  vol.gain.setValueAtTime(0.0001, t); vol.gain.exponentialRampToValueAtTime(gain, t + 0.012); vol.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(vol).connect(a.destination); osc.start(t); osc.stop(t + dur + 0.02);
}

function whoosh() {
  const a = audio(); if (!a) return;
  if (!noise) {
    noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.currentTime, src = a.createBufferSource(), filter = a.createBiquadFilter(), vol = a.createGain();
  src.buffer = noise; filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(250, t); filter.frequency.exponentialRampToValueAtTime(1600, t + 0.35); filter.frequency.exponentialRampToValueAtTime(300, t + 0.8);
  vol.gain.setValueAtTime(0.0001, t); vol.gain.exponentialRampToValueAtTime(0.07, t + 0.3); vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  src.connect(filter).connect(vol).connect(a.destination); src.start(t); src.stop(t + 0.85);
}

export const sfx = {
  click: () => tone(660, { dur: 0.08, type: 'triangle', to: 880 }),
  whoosh,
  hologram: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.9, gain: 0.045 })),
  tick: () => tone(1100, { dur: 0.04, type: 'square', gain: 0.025 }),
  right: () => [659, 880, 1319].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.28, type: 'triangle' })),
  wrong: () => tone(220, { dur: 0.4, type: 'sawtooth', gain: 0.05, to: 110 }),
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.14, dur: i === 3 ? 0.9 : 0.22, type: 'triangle', gain: 0.1 })),
  toggle: () => (muted = !muted),
};
