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

  combo(streak: number): void {
    const base = 523.25 * Math.pow(1.06, Math.min(streak, 8));
    this.playTone(base, 0.1, 'triangle', 0, 0.09);
    this.playTone(base * 1.25, 0.12, 'triangle', 0.07, 0.09);
    this.playTone(base * 1.5, 0.18, 'sine', 0.14, 0.08);
  }

  wrong(): void {
    this.playTone(240, 0.14, 'sawtooth', 0, 0.05);
    this.playTone(190, 0.2, 'sawtooth', 0.1, 0.05);
  }

  spinTick(): void {
    this.playTone(720, 0.03, 'square', 0, 0.03);
  }

  laser(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const startTime = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, startTime);
    osc.frequency.exponentialRampToValueAtTime(210, startTime + 0.18);
    gain.gain.setValueAtTime(0.07, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.19);
  }

  jump(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const startTime = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, startTime);
    osc.frequency.exponentialRampToValueAtTime(680, startTime + 0.14);
    gain.gain.setValueAtTime(0.08, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.16);
  }

  unlock(): void {
    this.playTone(880, 0.08, 'sine', 0, 0.07);
    this.playTone(1174.66, 0.12, 'triangle', 0.07, 0.08);
    this.playTone(1567.98, 0.2, 'sine', 0.15, 0.07);
  }

  splash(): void {
    this.playTone(420, 0.06, 'sine', 0, 0.05);
    this.playTone(630, 0.08, 'sine', 0.05, 0.04);
  }

  pop(): void {
    this.playTone(580, 0.05, 'sine', 0, 0.06);
    this.playTone(760, 0.07, 'triangle', 0.03, 0.05);
  }

  tileSwap(): void {
    this.playTone(460, 0.05, 'triangle', 0, 0.05);
    this.playTone(590, 0.06, 'triangle', 0.04, 0.05);
  }

  tickUrgent(): void {
    this.playTone(920, 0.05, 'square', 0, 0.035);
  }

  victory(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playTone(freq, 0.22, 'triangle', idx * 0.09, 0.1);
    });
  }
}

export const soundFx = new SoundEffects();
