// Bloomkeeper sound: tiny WebAudio synth, no audio files and no network.
// Browsers need a user gesture first, so the context wakes on first input.

export class Sfx {
  constructor() {
    this.ctx = null;
  }

  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
  }

  tone(freq, seconds, type = 'sine', volume = 0.12, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + seconds + 0.02);
  }

  play(event) {
    if (!this.ctx) return;
    switch (event.type) {
      case 'plant': this.tone(320, 0.12, 'triangle', 0.14, 190); break;
      case 'water': this.tone(700, 0.22, 'sine', 0.08, 340); break;
      case 'harvest': this.tone(660, 0.1, 'triangle', 0.14); setTimeout(() => this.tone(990, 0.14, 'triangle', 0.12), 70); break;
      case 'ripe': this.tone(880, 0.12, 'sine', 0.1); break;
      case 'shoo': this.tone(500, 0.14, 'square', 0.06, 900); break;
      case 'pest': this.tone(180, 0.16, 'sawtooth', 0.05, 120); break;
      case 'buy': this.tone(1180, 0.08, 'triangle', 0.1); break;
      case 'deny': this.tone(160, 0.16, 'square', 0.07); break;
      case 'life': this.tone(300, 0.3, 'sawtooth', 0.1, 110); break;
      case 'day': this.tone(523, 0.12, 'triangle', 0.1); setTimeout(() => this.tone(784, 0.16, 'triangle', 0.1), 100); break;
      case 'over': this.tone(392, 0.25, 'triangle', 0.12); setTimeout(() => this.tone(262, 0.4, 'triangle', 0.12), 220); break;
      default: break;
    }
  }
}
