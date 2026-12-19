const MUTE_KEY = 'neon-pulse:muted:v1';

// Pentatonic frequencies for combo-climbing melodic hits
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = this.readMuted();
  }

  readMuted() {
    try {
      return window.localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  saveMuted() {
    try {
      window.localStorage.setItem(MUTE_KEY, String(this.muted));
    } catch {
      // Ignore storage failures
    }
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    this.saveMuted();
    if (!this.muted) {
      this.playTick();
    }
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', gainVal = 0.14, delay = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTick() {
    this.playTone(520, 0.06, 'triangle', 0.07, 0, 680);
  }

  playStart() {
    this.playTone(261.63, 0.12, 'triangle', 0.12, 0);
    this.playTone(329.63, 0.12, 'triangle', 0.12, 0.06);
    this.playTone(392.0, 0.22, 'sine', 0.14, 0.12);
  }

  playGood(combo) {
    const idx = Math.min(SCALE.length - 1, Math.floor(combo / 2));
    const base = SCALE[idx];
    this.playTone(base, 0.14, 'triangle', 0.13, 0, base * 1.04);
  }

  playPerfect(combo, isBonus = false) {
    const idx = Math.min(SCALE.length - 1, combo % SCALE.length);
    const base = SCALE[idx];
    this.playTone(base, 0.2, 'sine', 0.16, 0);
    this.playTone(base * 1.5, 0.24, 'triangle', 0.09, 0.02);
    this.playTone(110, 0.11, 'sine', 0.14, 0, 58);
    if (isBonus) {
      this.playTone(base * 2, 0.26, 'sine', 0.1, 0.05);
    }
  }

  playDodge() {
    this.playTone(440, 0.08, 'sine', 0.08, 0, 560);
    this.playTone(660, 0.12, 'sine', 0.06, 0.05);
  }

  playMiss() {
    this.playTone(170, 0.22, 'sawtooth', 0.09, 0, 72);
    this.playTone(118, 0.26, 'square', 0.05, 0.03, 54);
  }

  playPhaseUp() {
    this.playTone(392.0, 0.14, 'triangle', 0.11, 0);
    this.playTone(523.25, 0.14, 'triangle', 0.11, 0.07);
    this.playTone(659.25, 0.18, 'sine', 0.12, 0.14);
    this.playTone(783.99, 0.32, 'sine', 0.14, 0.21);
  }

  playGameOver() {
    this.playTone(392.0, 0.2, 'triangle', 0.12, 0, 329.63);
    this.playTone(293.66, 0.22, 'triangle', 0.11, 0.14, 246.94);
    this.playTone(196.0, 0.42, 'sawtooth', 0.08, 0.28, 92);
  }
}

export const sound = new SoundEngine();
