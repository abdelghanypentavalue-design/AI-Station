class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private ambientOsc: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientPlaying = false;

  private getContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    return this.ctx;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stopAmbient();
  }

  private playTone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.1,
    fadeOut = true
  ) {
    if (!this.enabled) return;

    try {
      const ctx = this.getContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);

      if (fadeOut) {
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch {
      /* audio not available */
    }
  }

  playClick() {
    this.playTone(800, 0.08, 'sine', 0.05);
  }

  playHover() {
    this.playTone(600, 0.05, 'sine', 0.03);
  }

  playSubmit() {
    if (!this.enabled) return;
    this.playTone(440, 0.15, 'sine', 0.08);
    setTimeout(() => this.playTone(660, 0.15, 'sine', 0.08), 100);
    setTimeout(() => this.playTone(880, 0.2, 'sine', 0.06), 200);
  }

  playGenerationStart() {
    if (!this.enabled) return;
    for (let i = 0; i < 5; i++) {
      setTimeout(() => this.playTone(300 + i * 80, 0.1, 'triangle', 0.04), i * 120);
    }
  }

  playGenerationComplete() {
    if (!this.enabled) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.3, 'sine', 0.06), i * 150);
    });
  }

  playError() {
    this.playTone(200, 0.3, 'sawtooth', 0.06);
    setTimeout(() => this.playTone(150, 0.4, 'sawtooth', 0.05), 200);
  }

  playTransition() {
    this.playTone(400, 0.2, 'sine', 0.04);
    setTimeout(() => this.playTone(500, 0.3, 'sine', 0.03), 150);
  }

  startAmbient() {
    if (!this.enabled || this.ambientPlaying) return;

    try {
      const ctx = this.getContext();
      this.ambientGain = ctx.createGain();
      this.ambientGain.gain.setValueAtTime(0, ctx.currentTime);
      this.ambientGain.gain.linearRampToValueAtTime(0.015, ctx.currentTime + 3);
      this.ambientGain.connect(ctx.destination);

      this.ambientOsc = ctx.createOscillator();
      this.ambientOsc.type = 'sine';
      this.ambientOsc.frequency.setValueAtTime(55, ctx.currentTime);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.1, ctx.currentTime);
      lfoGain.gain.setValueAtTime(10, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(this.ambientOsc.frequency);
      lfo.start();

      this.ambientOsc.connect(this.ambientGain);
      this.ambientOsc.start();
      this.ambientPlaying = true;
    } catch {
      /* audio not available */
    }
  }

  stopAmbient() {
    if (this.ambientOsc) {
      try {
        this.ambientOsc.stop();
      } catch {
        /* already stopped */
      }
      this.ambientOsc = null;
    }
    this.ambientGain = null;
    this.ambientPlaying = false;
  }

  resume() {
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

export const soundEngine = new SoundEngine();
