import { loadPrefs, savePrefs } from './storage.js';

// Pentatonic frequencies for combo-climbing melodic hits
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

// Distinct selectable synthwave music styles
export const MUSIC_STYLES = {
  outrun: {
    id: 'outrun',
    label: 'Outrun',
    desc: 'Classic driving 80s bass & punchy kick',
    wave: 'sawtooth',
    arpWave: 'triangle',
    cutoffBase: 540,
    chords: [
      { bass: 55.0, arp: [220.0, 261.63, 329.63, 440.0] }, // Am
      { bass: 43.65, arp: [174.61, 220.0, 261.63, 349.23] }, // F
      { bass: 65.41, arp: [261.63, 329.63, 392.0, 523.25] }, // C
      { bass: 49.0, arp: [196.0, 246.94, 293.66, 392.0] } // G
    ]
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    desc: 'Moody nocturnal pulse & shimmering pads',
    wave: 'sawtooth',
    arpWave: 'sine',
    cutoffBase: 380,
    chords: [
      { bass: 43.65, arp: [174.61, 207.65, 261.63, 349.23] }, // Fm
      { bass: 69.3, arp: [277.18, 349.23, 415.3, 554.37] }, // Db
      { bass: 51.91, arp: [207.65, 261.63, 311.13, 415.3] }, // Ab
      { bass: 77.78, arp: [311.13, 392.0, 466.16, 622.25] } // Eb
    ]
  },
  hyperdrive: {
    id: 'hyperdrive',
    label: 'Hyperdrive',
    desc: 'High-energy bright neon arpeggios',
    wave: 'square',
    arpWave: 'triangle',
    cutoffBase: 720,
    chords: [
      { bass: 41.2, arp: [164.81, 196.0, 246.94, 329.63] }, // Em
      { bass: 65.41, arp: [261.63, 329.63, 392.0, 523.25] }, // C
      { bass: 73.42, arp: [293.66, 369.99, 440.0, 587.33] }, // D
      { bass: 61.74, arp: [246.94, 293.66, 369.99, 493.88] } // Bm
    ]
  }
};

class SoundEngine {
  constructor() {
    this.prefs = loadPrefs();
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.analyser = null;
    this.freqData = new Uint8Array(64);
    this.noiseBuffer = null;

    // Music sequencer state
    this.trackPlaying = false;
    this.stepTimer = null;
    this.stepIndex = 0;
    this.bpm = 108;
    this.phaseId = 1;
    this.slowMo = false;
    this.fever = false;
    this.boss = false;
    this.onBeatCallback = null;
    this.syntheticBeatEnergy = 0;
  }

  get musicMuted() {
    return this.prefs.musicMuted;
  }

  get sfxMuted() {
    return this.prefs.sfxMuted;
  }

  get musicVol() {
    return this.prefs.musicVol;
  }

  get sfxVol() {
    return this.prefs.sfxVol;
  }

  get musicStyle() {
    return this.prefs.musicStyle || 'outrun';
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      this.applyGains();
      this.musicGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.25);
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  applyGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.prefs.musicMuted ? 0 : this.prefs.musicVol * 0.45, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.prefs.sfxMuted ? 0 : this.prefs.sfxVol * 0.9, now, 0.02);
  }

  setMusicVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol)));
    this.prefs.musicVol = clamped;
    if (clamped > 0 && this.prefs.musicMuted) this.prefs.musicMuted = false;
    savePrefs(this.prefs);
    this.applyGains();
  }

  setSfxVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol)));
    this.prefs.sfxVol = clamped;
    if (clamped > 0 && this.prefs.sfxMuted) this.prefs.sfxMuted = false;
    savePrefs(this.prefs);
    this.applyGains();
  }

  setMusicStyle(styleId) {
    if (!MUSIC_STYLES[styleId]) return;
    this.prefs.musicStyle = styleId;
    savePrefs(this.prefs);
    this.playTick();
  }

  toggleMusic() {
    this.prefs.musicMuted = !this.prefs.musicMuted;
    savePrefs(this.prefs);
    this.ensureContext();
    this.applyGains();
    if (!this.prefs.musicMuted) this.playTick();
    return this.prefs.musicMuted;
  }

  toggleSfx() {
    this.prefs.sfxMuted = !this.prefs.sfxMuted;
    savePrefs(this.prefs);
    this.ensureContext();
    this.applyGains();
    if (!this.prefs.sfxMuted) this.playTick();
    return this.prefs.sfxMuted;
  }

  setTrackState({ bpm, phaseId, slowMo, fever, boss }) {
    if (typeof bpm === 'number') this.bpm = Math.max(68, Math.min(172, bpm));
    if (typeof phaseId === 'number') this.phaseId = phaseId;
    if (typeof slowMo === 'boolean') this.slowMo = slowMo;
    if (typeof fever === 'boolean') this.fever = fever;
    if (typeof boss === 'boolean') this.boss = boss;
  }

  getEqualizerLevels(barCount = 24, dt = 0.016) {
    this.syntheticBeatEnergy = Math.max(0, this.syntheticBeatEnergy - dt * 2.8);
    const levels = new Array(barCount).fill(0);
    if (this.analyser && this.trackPlaying && !this.prefs.musicMuted && this.prefs.musicVol > 0.02) {
      this.analyser.getByteFrequencyData(this.freqData);
      const usefulBins = Math.min(40, this.freqData.length);
      for (let i = 0; i < barCount; i++) {
        const binIdx = Math.floor((i / barCount) * usefulBins);
        levels[i] = this.freqData[binIdx] / 255;
      }
      return levels;
    }
    // Gentle rhythmic fallback so the horizon equalizer still breathes when muted/title
    const t = performance.now() / 1000;
    for (let i = 0; i < barCount; i++) {
      const center = 1 - Math.abs(i / (barCount - 1) - 0.5) * 1.4;
      const wave = 0.14 + 0.12 * Math.sin(t * 2.6 + i * 0.55) + this.syntheticBeatEnergy * 0.52 * Math.max(0.2, center);
      levels[i] = Math.max(0.05, Math.min(1, wave));
    }
    return levels;
  }

  startMusic(onBeat = null) {
    this.onBeatCallback = onBeat;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopMusic();
    this.trackPlaying = true;
    this.stepIndex = 0;
    this.scheduleNextStep();
  }

  stopMusic() {
    this.trackPlaying = false;
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  scheduleNextStep() {
    if (!this.trackPlaying) return;
    const mult = this.slowMo ? 0.66 : this.boss ? 1.16 : this.fever ? 1.12 : 1;
    const effectiveBpm = this.bpm * mult;
    const eighthMs = Math.max(115, (60000 / effectiveBpm) / 2);

    this.playSequencerStep(this.stepIndex, eighthMs / 1000);
    if (this.stepIndex % 2 === 0) {
      this.syntheticBeatEnergy = 1;
      if (typeof this.onBeatCallback === 'function') {
        this.onBeatCallback(Math.floor(this.stepIndex / 2));
      }
    }

    this.stepIndex = (this.stepIndex + 1) % 32;
    this.stepTimer = setTimeout(() => this.scheduleNextStep(), eighthMs);
  }

  playSequencerStep(step, stepSec) {
    if (this.prefs.musicMuted || !this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const style = MUSIC_STYLES[this.musicStyle] || MUSIC_STYLES.outrun;
    const chord = style.chords[Math.floor(step / 8) % style.chords.length];
    const barStep = step % 8;

    // 1. Driving 8th-note synthwave bass
    const bassOsc = ctx.createOscillator();
    const bassFilter = ctx.createBiquadFilter();
    const bassGain = ctx.createGain();
    bassOsc.type = style.wave;
    const octave = barStep === 6 || barStep === 7 ? 2 : 1;
    bassOsc.frequency.setValueAtTime(chord.bass * (this.slowMo ? 0.94 : 1) * octave, now);
    bassFilter.type = 'lowpass';
    const baseCutoff = this.boss ? style.cutoffBase * 1.65 : this.fever ? style.cutoffBase * 1.45 : this.slowMo ? 240 : style.cutoffBase;
    bassFilter.frequency.setValueAtTime(baseCutoff * 1.7, now);
    bassFilter.frequency.exponentialRampToValueAtTime(Math.max(120, baseCutoff * 0.48), now + stepSec * 0.85);
    bassFilter.Q.setValueAtTime(this.boss ? 4.4 : 3.2, now);
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(style.wave === 'square' ? 0.13 : this.fever || this.boss ? 0.24 : 0.19, now + 0.01);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + stepSec * 0.9);
    bassOsc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(this.musicGain);
    bassOsc.start(now);
    bassOsc.stop(now + stepSec);

    // 2. Retro kick on quarter notes
    if (barStep % 2 === 0) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(this.boss ? 152 : 132, now);
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      kGain.gain.setValueAtTime(this.boss ? 0.38 : 0.32, now);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      kick.connect(kGain);
      kGain.connect(this.musicGain);
      kick.start(now);
      kick.stop(now + 0.2);
    }

    // 3. Snare/clap on backbeat
    if ((barStep === 2 || barStep === 6) && this.noiseBuffer && !this.slowMo) {
      const snare = ctx.createBufferSource();
      snare.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.Q.setValueAtTime(0.9, now);
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(this.boss || this.fever ? 0.17 : 0.11, now);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      snare.connect(filter);
      filter.connect(sGain);
      sGain.connect(this.musicGain);
      snare.start(now);
      snare.stop(now + 0.16);
    }

    // 4. Crisp off-beat hi-hat
    if (barStep % 2 === 1 && this.noiseBuffer) {
      const hat = ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6500, now);
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(this.fever || this.boss ? 0.068 : 0.036, now);
      hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      hat.connect(hp);
      hp.connect(hGain);
      hGain.connect(this.musicGain);
      hat.start(now);
      hat.stop(now + 0.055);
    }

    // 5. Shimmering arpeggio sparkle
    if (this.fever || this.boss || this.musicStyle === 'hyperdrive' || this.phaseId >= 2 || barStep % 2 === 0) {
      const arpNote = chord.arp[barStep % chord.arp.length] * (this.fever || this.boss ? 2 : 1);
      const arpOsc = ctx.createOscillator();
      const arpGain = ctx.createGain();
      arpOsc.type = style.arpWave;
      arpOsc.frequency.setValueAtTime(arpNote, now);
      arpGain.gain.setValueAtTime(0.0001, now);
      arpGain.gain.linearRampToValueAtTime(this.fever || this.boss ? 0.095 : 0.055, now + 0.015);
      arpGain.gain.exponentialRampToValueAtTime(0.0001, now + stepSec * 0.86);
      arpOsc.connect(arpGain);
      arpGain.connect(this.musicGain);
      arpOsc.start(now);
      arpOsc.stop(now + stepSec);
    }
  }

  playTone(freq, duration, type = 'sine', gainVal = 0.14, delay = 0, slideTo = null) {
    if (this.prefs.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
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
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTick() { this.playTone(520, 0.06, 'triangle', 0.07, 0, 680); }

  playStart() {
    this.playTone(261.63, 0.12, 'triangle', 0.13, 0);
    this.playTone(329.63, 0.12, 'triangle', 0.13, 0.06);
    this.playTone(392.0, 0.22, 'sine', 0.15, 0.12);
  }

  playGood(combo) {
    const base = SCALE[Math.min(SCALE.length - 1, Math.floor(combo / 2))];
    this.playTone(base, 0.14, 'triangle', 0.13, 0, base * 1.04);
  }

  playPerfect(combo, isBonus = false) {
    const base = SCALE[Math.min(SCALE.length - 1, combo % SCALE.length)];
    this.playTone(base, 0.2, 'sine', 0.16, 0);
    this.playTone(base * 1.5, 0.24, 'triangle', 0.09, 0.02);
    this.playTone(110, 0.11, 'sine', 0.15, 0, 58);
    if (isBonus) this.playTone(base * 2, 0.26, 'sine', 0.11, 0.05);
  }

  playChainStep(step) {
    const freqs = [392.0, 523.25, 659.25];
    const f = freqs[Math.min(2, step)];
    this.playTone(f, 0.12, 'triangle', 0.14, 0, f * 1.08);
    if (step === 2) {
      this.playTone(783.99, 0.28, 'sine', 0.16, 0.04);
      this.playTone(1046.5, 0.34, 'sine', 0.11, 0.09);
    }
  }

  playDoubleTapFirst() { this.playTone(440, 0.09, 'triangle', 0.13, 0, 580); }
  playHoldStart() { this.playTone(220, 0.18, 'sine', 0.11, 0, 330); }

  playHoldComplete(combo) {
    const base = SCALE[Math.min(SCALE.length - 1, combo % SCALE.length)];
    this.playTone(base, 0.18, 'triangle', 0.15, 0, base * 1.25);
    this.playTone(base * 1.5, 0.26, 'sine', 0.12, 0.05);
    this.playTone(base * 2, 0.3, 'sine', 0.09, 0.1);
  }

  playBossEnter() {
    this.playTone(146.83, 0.28, 'sawtooth', 0.12, 0, 110);
    this.playTone(220.0, 0.24, 'sawtooth', 0.09, 0.16, 164.81);
    this.playTone(110.0, 0.5, 'sawtooth', 0.13, 0.32, 65.41);
  }

  playBossHit() {
    this.playTone(196, 0.12, 'sawtooth', 0.11, 0, 96);
    this.playTone(523.25, 0.14, 'triangle', 0.12, 0.02, 784);
  }

  playBossDefeat() {
    this.playTone(261.63, 0.15, 'triangle', 0.15, 0);
    this.playTone(329.63, 0.15, 'triangle', 0.15, 0.09);
    this.playTone(392.0, 0.15, 'triangle', 0.15, 0.18);
    this.playTone(523.25, 0.24, 'sine', 0.17, 0.27);
    this.playTone(659.25, 0.36, 'sine', 0.16, 0.36);
    this.playTone(1046.5, 0.5, 'sine', 0.14, 0.45);
  }

  playDodge() {
    this.playTone(440, 0.08, 'sine', 0.08, 0, 560);
    this.playTone(660, 0.12, 'sine', 0.06, 0.05);
  }

  playPowerup() {
    this.playTone(523.25, 0.12, 'triangle', 0.14, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.14, 0.06);
    this.playTone(783.99, 0.14, 'sine', 0.15, 0.12);
    this.playTone(1046.5, 0.28, 'sine', 0.12, 0.18);
  }

  playFeverStart() {
    this.playTone(329.63, 0.12, 'sawtooth', 0.08, 0);
    this.playTone(440.0, 0.12, 'sawtooth', 0.08, 0.05);
    this.playTone(523.25, 0.15, 'triangle', 0.13, 0.1);
    this.playTone(659.25, 0.2, 'sine', 0.14, 0.16);
    this.playTone(1046.5, 0.34, 'sine', 0.12, 0.22);
  }

  playShieldBlock() {
    this.playTone(340, 0.14, 'triangle', 0.13, 0, 520);
    this.playTone(680, 0.2, 'sine', 0.09, 0.05, 420);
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

  playUnlock() {
    this.playTone(523.25, 0.12, 'sine', 0.12, 0);
    this.playTone(659.25, 0.12, 'sine', 0.12, 0.08);
    this.playTone(783.99, 0.14, 'sine', 0.13, 0.16);
    this.playTone(1046.5, 0.3, 'triangle', 0.13, 0.24);
  }

  playGameOver() {
    this.playTone(392.0, 0.2, 'triangle', 0.12, 0, 329.63);
    this.playTone(293.66, 0.22, 'triangle', 0.11, 0.14, 246.94);
    this.playTone(196.0, 0.42, 'sawtooth', 0.08, 0.28, 92);
  }
}

export const sound = new SoundEngine();
