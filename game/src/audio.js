// Procedural Web Audio: station bell, paper flips, stamp thumps, a distant
// train and two quiet ambient loops. No audio files. Starts on first input.
let ctx = null, master = null, muted = false, ambientStarted = false;
let noiseSeed = 22222;
function noiseRand() { noiseSeed = (Math.imul(noiseSeed, 1103515245) + 12345) >>> 0; return noiseSeed / 4294967296; }
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbient();
}
export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(dur, filterFreq, gain = 0.15, type = 'bandpass', delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (noiseRand() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t);
}
export const sfx = {
  bell() { [523, 784, 1046, 1318].forEach((f, i) => tone(f, 1.6, 'sine', 0.16 - i * 0.03)); noise(0.08, 2400, 0.05); },
  flip() { noise(0.14, 1800, 0.16); tone(340, 0.1, 'triangle', 0.05, 520); },
  stamp() { tone(96, 0.22, 'sine', 0.42, 52); noise(0.1, 420, 0.2, 'lowpass'); },
  sendHome() { noise(0.3, 900, 0.18); tone(420, 0.34, 'triangle', 0.1, 140); },
  transfer() { tone(440, 0.28, 'sine', 0.12, 880); noise(0.2, 2600, 0.06); },
  pick() { tone(660, 0.09, 'triangle', 0.1, 760); },
  place() { noise(0.09, 1200, 0.14); tone(220, 0.09, 'triangle', 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, 'triangle', 0.16, null, i * 0.13)); sfx.bell(); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.8, 'triangle', 0.14, null, i * 0.18)); },
  train() { noise(2.6, 240, 0.12, 'lowpass'); [0, 0.5, 1, 1.5].forEach(d => noise(0.12, 300, 0.1, 'lowpass', d)); },
};
function startAmbient() {
  if (ambientStarted || !ctx) return;
  ambientStarted = true;
  // Rain on the station roof: looped filtered noise, very quiet.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = noiseRand() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 2.4; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  const g = ctx.createGain(); g.gain.value = 0.045;
  src.connect(filter); filter.connect(g); g.connect(master); src.start();
  // A slow two-chord pad under everything, like a distant organ.
  const pad = () => {
    if (!ctx) return;
    [[196, 247, 294], [175, 220, 262]].forEach((chord, ci) => {
      chord.forEach(f => tone(f, 7.5, 'sine', 0.018, null, ci * 4));
    });
    setTimeout(pad, 8000);
  };
  pad();
}
