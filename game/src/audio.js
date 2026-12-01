// audio.js — original WebAudio synthesis, no samples. Every sound is a short envelope
// over oscillators or filtered noise, built the first time the player interacts.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const Ctor = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
      master = null;
    }
    return ctx;
  }

  function noise() {
    if (noiseBuffer || !ctx) return noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  function tone(freq, dur, options = {}) {
    const { type = 'sine', gain = 0.2, slide = 0, delay = 0, attack = 0.006, release = null } = options;
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slide !== 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    }
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + (release || dur));
    osc.connect(env).connect(master);
    osc.start(t0);
    osc.stop(t0 + (release || dur) + 0.03);
  }

  function hiss(dur, options = {}) {
    const { gain = 0.18, from = 1600, to = 500, delay = 0, type = 'bandpass' } = options;
    if (!ensure()) return;
    const buffer = noise();
    if (!buffer) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
    filter.Q.value = 0.8;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.03, dur * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(env).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  function play(name) {
    if (muted) return;
    if (!ensure()) return;
    switch (name) {
      case 'till':
        hiss(0.18, { gain: 0.14, from: 900, to: 220, type: 'lowpass' });
        tone(96, 0.16, { type: 'sine', gain: 0.16, slide: -30 });
        break;
      case 'plant':
        tone(392, 0.1, { type: 'triangle', gain: 0.12 });
        tone(587, 0.12, { type: 'triangle', gain: 0.09, delay: 0.06 });
        break;
      case 'water':
        hiss(0.32, { gain: 0.11, from: 2400, to: 600, type: 'bandpass' });
        tone(720, 0.18, { type: 'sine', gain: 0.05, slide: -260 });
        break;
      case 'harvest':
        tone(523, 0.16, { type: 'triangle', gain: 0.14 });
        tone(659, 0.16, { type: 'triangle', gain: 0.12, delay: 0.07 });
        tone(784, 0.24, { type: 'triangle', gain: 0.1, delay: 0.14 });
        break;
      case 'weed':
        hiss(0.12, { gain: 0.12, from: 3000, to: 1200, type: 'highpass' });
        break;
      case 'sell':
        tone(880, 0.12, { type: 'sine', gain: 0.15 });
        tone(1174, 0.18, { type: 'sine', gain: 0.12, delay: 0.08 });
        tone(1318, 0.22, { type: 'sine', gain: 0.08, delay: 0.16 });
        break;
      case 'buy':
        tone(330, 0.08, { type: 'square', gain: 0.07 });
        tone(440, 0.1, { type: 'square', gain: 0.05, delay: 0.05 });
        break;
      case 'sleep':
        tone(220, 0.7, { type: 'triangle', gain: 0.12, slide: -90, release: 0.9 });
        tone(660, 0.8, { type: 'sine', gain: 0.05, delay: 0.25, release: 1.1 });
        break;
      case 'error':
        tone(150, 0.12, { type: 'square', gain: 0.06, slide: -30 });
        break;
      case 'click':
      default:
        tone(520, 0.05, { type: 'sine', gain: 0.05 });
        break;
    }
  }

  function unlock() {
    ensure();
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.22;
    return muted;
  }

  return {
    unlock,
    play,
    toggleMute,
    get muted() {
      return muted;
    },
  };
}
