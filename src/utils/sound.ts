class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    gainVal = 0.08
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  click(): void {
    this.playTone(540, 0.06, 'sine', 0, 0.04);
  }

  correct(): void {
    this.playTone(523.25, 0.12, 'triangle', 0, 0.09);
    this.playTone(659.25, 0.14, 'triangle', 0.08, 0.09);
    this.playTone(783.99, 0.2, 'triangle', 0.16, 0.09);
  }

  wrong(): void {
    this.playTone(240, 0.14, 'sawtooth', 0, 0.05);
    this.playTone(190, 0.2, 'sawtooth', 0.1, 0.05);
  }

  spinTick(): void {
    this.playTone(720, 0.03, 'square', 0, 0.03);
  }

  victory(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playTone(freq, 0.22, 'triangle', idx * 0.09, 0.1);
    });
  }
}

export const soundFx = new SoundEffects();
