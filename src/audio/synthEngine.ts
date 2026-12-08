/**
 * Pure Web Audio API Synthesizer (<5 KB, zero external audio assets).
 * Muted (Audio: Off) by default until explicitly toggled on by the visitor.
 */
class ArchitecturalSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneSubOsc: OscillatorNode | null = null;
  private active = false;

  public isActive(): boolean {
    return this.active;
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, this.ctx.currentTime);
      filter.Q.setValueAtTime(1.1, this.ctx.currentTime);

      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(0.014, this.ctx.currentTime);

      this.droneOsc = this.ctx.createOscillator();
      this.droneOsc.type = 'sine';
      this.droneOsc.frequency.setValueAtTime(65.41, this.ctx.currentTime);

      this.droneSubOsc = this.ctx.createOscillator();
      this.droneSubOsc.type = 'sine';
      this.droneSubOsc.frequency.setValueAtTime(130.81, this.ctx.currentTime);

      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.0035, this.ctx.currentTime);

      this.droneOsc.connect(filter);
      this.droneSubOsc.connect(subGain);
      subGain.connect(filter);
      filter.connect(droneGain);
      droneGain.connect(this.masterGain);

      this.droneOsc.start();
      this.droneSubOsc.start();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return true;
  }

  public toggle(): boolean {
    if (!this.active) {
      if (!this.ensureContext()) return false;
      this.active = true;
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(1.0, now, 0.14);
      }
      this.playSubtleClick();
      return true;
    }

    this.active = false;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
    return false;
  }

  public playWingTick(index: number): void {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    const baseFreq = 440 + index * 38;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.68, now + 0.045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 1.35, now);
    filter.Q.setValueAtTime(3.0, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playSuiteTransition(entering: boolean): void {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(entering ? 210 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(entering ? 560 : 190, now + 0.28);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(entering ? 480 : 900, now);
    filter.frequency.exponentialRampToValueAtTime(entering ? 1400 : 340, now + 0.28);
    filter.Q.setValueAtTime(1.8, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.042, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playSubtleClick(): void {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.025);

    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public dispose(): void {
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
      } catch {
        // already stopped
      }
      this.droneOsc = null;
    }
    if (this.droneSubOsc) {
      try {
        this.droneSubOsc.stop();
      } catch {
        // already stopped
      }
      this.droneSubOsc = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.active = false;
  }
}

export const archSynth = new ArchitecturalSynthEngine();
