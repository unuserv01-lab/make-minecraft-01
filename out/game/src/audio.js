// TIDEPOOL's sound is made, not loaded: filtered noise for the surf, short tones and noise bursts for
// digging, placing, shells, winning and drowning. Nothing touches the network, and the AudioContext
// only starts after the first real gesture.
let ctx = null;
let master = null;
let surfGain = null;
let surfFilter = null;
let muted = false;
let started = false;

const MASTER_LEVEL = 0.45;

function makeNoise(seconds) {
  const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < frames; i += 1) {
    brown = (brown + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = brown * 3.5;
  }
  return buffer;
}

/** Build the audio graph on first call; afterwards just resume it if the browser paused it. */
export function initAudio() {
  if (ctx === null) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();

    master = ctx.createGain();
    master.gain.value = MASTER_LEVEL;
    master.connect(ctx.destination);

    const surf = ctx.createBufferSource();
    surf.buffer = makeNoise(4);
    surf.loop = true;
    surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 520;
    surfGain = ctx.createGain();
    surfGain.gain.value = 0;
    surf.connect(surfFilter).connect(surfGain).connect(master);
    surf.start();

    // Slow filter swell, so the surf rolls in and out on its own.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 180;
    lfo.connect(lfoDepth).connect(surfFilter.frequency);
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
  if (master) master.gain.value = muted ? 0 : MASTER_LEVEL;
}

export function isMuted() {
  return muted;
}

/** Tie the surf to the tide: loud and bright at high water, a whisper at dead low. */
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
  src.buffer = makeNoise(0.4);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = cutoff;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + time);
  src.connect(band).connect(amp).connect(master);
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
