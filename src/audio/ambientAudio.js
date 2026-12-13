/**
 * Lightweight Web Audio API ambient soundscape & tactile UI sound effects.
 * Zero external audio assets required; initializes cleanly on user interaction.
 */
export class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.nodes = [];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  initAmbient() {
    if (this.masterGain) return;
    if (!this.ensureContext()) return;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // Warm low-pass filter for dreamy pad
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.2;
    filter.connect(this.masterGain);

    // Slow LFO modulating filter cutoff
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    this.nodes.push(lfo);

    // Soft harmonic chord (C2, G2, D3, E3)
    const freqs = [65.41, 98.0, 146.83, 164.81];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1.5) * 4;
      gain.gain.value = 0.045 / (idx * 0.35 + 1);
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
      this.nodes.push(osc);
    });
  }

  toggle() {
    this.initAmbient();
    if (!this.ctx || !this.masterGain) return false;

    const now = this.ctx.currentTime;
    this.isPlaying = !this.isPlaying;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(
      this.isPlaying ? 0.45 : 0.0001,
      now + 0.6
    );

    return this.isPlaying;
  }

  /**
   * Crisp, tactile open/close synth sound for panels (Menu & Controls).
   * Plays immediately on user click even when the background ambient drone is off.
   */
  playPanelSound(isOpen) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;

    // Soft resonant tonal sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    filter.type = 'lowpass';
    filter.frequency.value = isOpen ? 1800 : 1200;

    if (isOpen) {
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
    } else {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.11);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.085, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.18);

    // Subtle harmonic shimmer on open
    if (isOpen) {
      const shimmer = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(960, now + 0.02);
      shimmer.frequency.exponentialRampToValueAtTime(1280, now + 0.14);
      sGain.gain.setValueAtTime(0.0001, now + 0.02);
      sGain.gain.exponentialRampToValueAtTime(0.028, now + 0.045);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      shimmer.connect(sGain);
      sGain.connect(this.ctx.destination);
      shimmer.start(now + 0.02);
      shimmer.stop(now + 0.19);
    }
  }

  playTick(pitch = 520) {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.6, now + 0.06);
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }
}
