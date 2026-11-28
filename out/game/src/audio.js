// All of TIDEPOOL's sound, synthesised with WebAudio: a filtered-noise surf that swells with the tide,
// a blub when a shell comes up, a knock for a strike, a thud for a placed block, and little win and
// drown phrases. No files, no network. An AudioContext starts only on the first gesture.
let ctx = null;
let master = null;
let surfGain = null;
let surfFilter = null;
let muted = false;
let started = false;

function noiseBuffer(seconds) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

/** Start (or resume) the audio graph. Safe to call on every gesture. */
export function initAudio() {
  if (ctx === null) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.45;
    master.connect(ctx.destination);

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(4);
    source.loop = true;
    surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 520;
    surfGain = ctx.createGain();
    surfGain.gain.value = 0.0;
    source.connect(surfFilter).connect(surfGain).connect(master);
    source.start();

    // A slow swell in the filter, like a wave rolling in and back out.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(surfFilter.frequency);
    lfo.start();
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (!started) {
    started = true;
    sfx('splash');
  }
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.45;
}

export function isMuted() {
  return muted;
}

/** The surf follows the tide: loud and bright when the basin is full, a whisper when it drains. */
export function setTide(fill) {
  if (!surfGain || !ctx) return;
  const now = ctx.currentTime;
  const f = Math.max(0, Math.min(1, fill));
  surfGain.gain.setTargetAtTime(0.035 + f * 0.11, now, 0.6);
  surfFilter.frequency.setTargetAtTime(380 + f * 900, now, 0.8);
}

function tone({ type = 'sine', from, to, time = 0.14, gain = 0.18, delay = 0 }) {
  if (!ctx) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + time);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + time);
  osc.connect(amp).connect(master);
  osc.start(at);
  osc.stop(at + time + 0.02);
}

function burst({ cutoff = 900, time = 0.18, gain = 0.16, delay = 0 }) {
  if (!ctx) return;
  const at = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.4);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = cutoff;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + time);
  src.connect(filter).connect(amp).connect(master);
  src.start(at);
  src.stop(at + time + 0.02);
}

export function sfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'dig':
      burst({ cutoff: 420, time: 0.1, gain: 0.13 });
      tone({ type: 'triangle', from: 150, to: 90, time: 0.08, gain: 0.1 });
      break;
    case 'break':
      burst({ cutoff: 720, time: 0.16, gain: 0.15 });
      break;
    case 'place':
      tone({ type: 'square', from: 190, to: 120, time: 0.09, gain: 0.07 });
      burst({ cutoff: 300, time: 0.07, gain: 0.1 });
      break;
    case 'shell':
      tone({ type: 'sine', from: 880, to: 1320, time: 0.12, gain: 0.16 });
      tone({ type: 'sine', from: 1320, to: 1760, time: 0.14, gain: 0.1, delay: 0.09 });
      break;
    case 'splash':
      burst({ cutoff: 1100, time: 0.35, gain: 0.09 });
      break;
    case 'drown':
      tone({ type: 'sine', from: 300, to: 70, time: 1.1, gain: 0.2 });
      tone({ type: 'triangle', from: 180, to: 45, time: 1.3, gain: 0.12, delay: 0.15 });
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f, time: 0.22, gain: 0.13, delay: i * 0.13 });
      });
      break;
    default:
      break;
  }
}
