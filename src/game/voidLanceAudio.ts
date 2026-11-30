// 100% Procedural WebAudio API Synthesizer (GDD v2.0 Section 6 Spec)

export class VoidLanceAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicEnabled = true;

  // Continuous Plasma Surge charging oscillator (Sawtooth 120Hz -> 600Hz)
  private surgeOsc: OscillatorNode | null = null;
  private surgeGain: GainNode | null = null;

  // 128 BPM -> 16th note = 117.1875 ms
  private musicTimer: number | null = null;
  private musicActive = false;
  private bossMode = false;
  private stepIndex = 0;

  private readonly bassSeq = [
    110.0, 110.0, 130.81, 146.83,
    110.0, 164.81, 146.83, 130.81,
    98.0, 98.0, 130.81, 146.83,
    110.0, 196.0, 164.81, 130.81,
  ];

  private readonly bossSeq = [
    110.0, 220.0, 110.0, 164.81,
    110.0, 196.0, 110.0, 146.83,
    103.83, 207.65, 103.83, 155.56,
    98.0, 196.0, 130.81, 146.83,
  ];

  private readonly leadSeq = [
    440, 0, 523.25, 0,
    587.33, 0, 659.25, 523.25,
    0, 440, 392.0, 0,
    523.25, 587.33, 659.25, 0,
  ];

  public init(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.35;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.015);
    }
    if (muted) this.stopSurgeCharge();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setBossMode(active: boolean): void {
    this.bossMode = active;
  }

  public startMusic(): void {
    this.init();
    if (this.musicActive) return;
    this.musicActive = true;
    this.stepIndex = 0;

    const stepMs = (60 / 128 / 4) * 1000;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicActive || this.muted || !this.musicEnabled || !this.ctx || !this.masterGain) return;
      if (this.ctx.state !== 'running') return;
      this.playMusicStep();
    }, stepMs);
  }

  public stopMusic(): void {
    this.musicActive = false;
    this.stopSurgeCharge();
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicStep(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const step = this.stepIndex % 16;
    const seq = this.bossMode ? this.bossSeq : this.bassSeq;
    const freq = seq[step];

    if (freq > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.bossMode ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    if (Math.floor(this.stepIndex / 16) % 2 === 1) {
      const lead = this.leadSeq[step];
      if (lead > 0) {
        const oscL = this.ctx.createOscillator();
        const gainL = this.ctx.createGain();
        oscL.type = 'square';
        oscL.frequency.setValueAtTime(this.bossMode ? lead * 1.25 : lead, now);
        gainL.gain.setValueAtTime(0.038, now);
        gainL.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        oscL.connect(gainL);
        gainL.connect(this.masterGain);
        oscL.start(now);
        oscL.stop(now + 0.095);
      }
    }

    if (step % 4 === 0) {
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'triangle';
      kickOsc.frequency.setValueAtTime(120, now);
      kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.065);
      kickGain.gain.setValueAtTime(0.12, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      kickOsc.connect(kickGain);
      kickGain.connect(this.masterGain);
      kickOsc.start(now);
      kickOsc.stop(now + 0.075);
    } else if (step % 2 === 1 && this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 4800;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.035, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      noise.connect(filter);
      filter.connect(ng);
      ng.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.035);
    }

    this.stepIndex++;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 0.7;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Normal Shot: Square wave, frequency sweep 880 Hz -> 220 Hz in 0.07s, gain 0.15 */
  public playShoot(variant: 'normal' | 'R' | 'B' | 'G' = 'normal'): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = variant === 'R' ? 'sawtooth' : 'square';

    const startFreq = variant === 'R' ? 960 : variant === 'B' ? 780 : variant === 'G' ? 680 : 880;
    const endFreq = variant === 'R' ? 240 : variant === 'B' ? 300 : 220;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.07);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Plasma Surge Charge: Sawtooth wave smoothly rising 120 Hz -> 600 Hz proportional to % charge */
  public updateSurgeCharge(ratio: number): void {
    if (this.muted) {
      this.stopSurgeCharge();
      return;
    }
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, ratio));

    if (!this.surgeOsc || !this.surgeGain) {
      this.surgeOsc = this.ctx.createOscillator();
      this.surgeGain = this.ctx.createGain();
      this.surgeOsc.type = 'sawtooth';
      this.surgeOsc.frequency.setValueAtTime(120 + clamped * 480, now);
      this.surgeGain.gain.setValueAtTime(0.06, now);
      this.surgeOsc.connect(this.surgeGain);
      this.surgeGain.connect(this.masterGain);
      this.surgeOsc.start(now);
    } else {
      this.surgeOsc.frequency.setTargetAtTime(120 + clamped * 480, now, 0.02);
      this.surgeGain.gain.setTargetAtTime(0.05 + clamped * 0.06, now, 0.02);
    }
  }

  public stopSurgeCharge(): void {
    if (this.surgeOsc && this.ctx) {
      try {
        this.surgeOsc.stop();
        this.surgeOsc.disconnect();
      } catch {
        // ignore if already stopped
      }
      this.surgeOsc = null;
    }
    if (this.surgeGain) {
      this.surgeGain.disconnect();
      this.surgeGain = null;
    }
  }

  /** Surge Lv.1/Lv.2 Shot: Square + Noise, sweep 520 Hz -> 80 Hz in 0.25s */
  public playSurgeFire(isMax = true): void {
    this.stopSurgeCharge();
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const dur = isMax ? 0.25 : 0.16;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + dur);
    gain.gain.setValueAtTime(isMax ? 0.24 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.01);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + dur);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(isMax ? 0.22 : 0.12, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.01);
      noise.connect(filter);
      filter.connect(ng);
      ng.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + dur + 0.02);
    }
  }

  /** Armor deflection (invulnerable hit): Short metallic click Triangle 1400 Hz, 0.03s */
  public playArmorDeflect(): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playHit(): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.04);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Enemy / Boss Explosion: White Noise through LowPass (1000 Hz -> 100 Hz), decay 0.2 - 0.6s */
  public playExplosion(large = false): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const dur = large ? 0.55 : 0.22;

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, now);
      filter.frequency.exponentialRampToValueAtTime(100, now + dur);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(large ? 0.36 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + dur + 0.02);
    }
  }

  /** Upgrade / Drone Dock: Fast 3-note arpeggio C5 - E5 - G5 on Square wave (0.05s per note) */
  public playPowerup(): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.055);
    });
  }

  public playPodAction(detached: boolean): void {
    if (!detached) {
      this.playPowerup();
      return;
    }
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(660, now + 0.04);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playPlayerHit(): void {
    this.stopSurgeCharge();
    this.playExplosion(true);
  }

  public playBossWarning(): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.28;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.linearRampToValueAtTime(620, t + 0.14);
      osc.frequency.linearRampToValueAtTime(340, t + 0.24);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.26);
    }
  }

  public playSelect(): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.035);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }
}
