// Bloomkeeper v2 — synthesized sound effects, no audio files, no network.
// One clear job: turn world events into short WebAudio tones.

export function createSoundBank() {
  let ctx = null;
  let master = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return true;
  }

  // One soft tone with a quick decay; the building block of every effect.
  function tone(freq, seconds, type = 'sine', delay = 0, slideTo = null) {
    if (!ensureContext()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.9, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  // A short filtered noise puff, for water and rustling leaves.
  function noisePuff(seconds, delay = 0, cutoff = 1800) {
    if (!ensureContext()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  const sounds = {
    plant() { tone(220, 0.12, 'triangle', 0, 330); noisePuff(0.08, 0, 900); },
    water() { noisePuff(0.5, 0, 2400); tone(520, 0.3, 'sine', 0.05, 340); },
    harvest() { tone(660, 0.1, 'triangle'); tone(880, 0.14, 'triangle', 0.07); tone(1320, 0.18, 'sine', 0.14); },
    ripe() { tone(990, 0.16, 'sine'); tone(1480, 0.2, 'sine', 0.08); },
    pest() { tone(180, 0.16, 'sawtooth', 0, 120); },
    shoo() { tone(420, 0.12, 'square', 0, 760); noisePuff(0.1, 0.02, 1600); },
    wilt() { tone(320, 0.35, 'triangle', 0, 140); },
    life() { tone(240, 0.2, 'sawtooth'); tone(160, 0.3, 'sawtooth', 0.12); },
    buy() { tone(1175, 0.09, 'sine'); tone(1568, 0.12, 'sine', 0.06); },
    clear() { noisePuff(0.16, 0, 700); },
    day() { tone(523, 0.14, 'triangle'); tone(659, 0.14, 'triangle', 0.1); tone(784, 0.2, 'triangle', 0.2); },
    click() { tone(740, 0.06, 'sine'); },
    over() { tone(392, 0.3, 'triangle'); tone(311, 0.3, 'triangle', 0.22); tone(262, 0.55, 'triangle', 0.44); },
  };

  return {
    // Play the effect named by a world event; unknown events stay silent.
    play(eventName) {
      const fn = sounds[eventName];
      if (fn) {
        try { fn(); } catch { /* audio must never break the game */ }
      }
    },
    // Browsers unlock audio on a user gesture; call this from input handlers.
    unlock() {
      try { ensureContext(); } catch { /* ignore */ }
    },
  };
}
