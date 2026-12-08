/**
 * Pure Web Audio API Synthesizer (<5 KB, zero external audio assets).
 * Generates:
 *  - Quiet 65.4 Hz harmonic ambient drone (gain 0.015)
 *  - Initialization spatial chime
 *  - Mechanical orbital snap ticks between stations
 *  - Crisp harmonic shatter sweep when expanding/collapsing orbital rings
 */
class OrbitalSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneSubOsc: OscillatorNode | null = null;
  private initialized = false;
  private muted = false;

  public init(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Low-pass filter for warm dark-space drone
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(145, this.ctx.currentTime);
      droneFilter.Q.setValueAtTime(1.2, this.ctx.currentTime);

      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(0.015, this.ctx.currentTime);

      this.droneOsc = this.ctx.createOscillator();
      this.droneOsc.type = 'sine';
      this.droneOsc.frequency.setValueAtTime(65.41, this.ctx.currentTime); // C2

      this.droneSubOsc = this.ctx.createOscillator();
      this.droneSubOsc.type = 'sine';
      this.droneSubOsc.frequency.setValueAtTime(130.81, this.ctx.currentTime); // C3 subtle overtone

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.004, this.ctx.currentTime);

      this.droneOsc.connect(droneFilter);
      this.droneSubOsc.connect(overtoneGain);
      overtoneGain.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(this.masterGain);

      this.droneOsc.start();
      this.droneSubOsc.start();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.muted = false;
    this.initialized = true;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.setTargetAtTime(1.0, now, 0.18);

    this.playInitChime();
    return true;
  }

  public isActive(): boolean {
    return this.initialized && !this.muted;
  }

  public toggleMute(): boolean {
    if (!this.initialized) {
      this.init();
      return true;
    }
    this.muted = !this.muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 1.0, now, 0.08);
    }
    return !this.muted;
  }

  public playInitChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [130.81, 196.0, 261.63];

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.045 / (idx + 1), now + idx * 0.045 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.95);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 1.0);
    });
  }

  public playStationTick(stationIndex: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = 460 + stationIndex * 42;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 1.4, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playShatterSweep(expanding: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    overtone.type = 'sine';

    const startFreq = expanding ? 190 : 540;
    const endFreq = expanding ? 620 : 170;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.32);

    overtone.frequency.setValueAtTime(startFreq * 2.0, now);
    overtone.frequency.exponentialRampToValueAtTime(endFreq * 1.5, now + 0.32);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(expanding ? 420 : 980, now);
    filter.frequency.exponentialRampToValueAtTime(expanding ? 1600 : 320, now + 0.32);
    filter.Q.setValueAtTime(2.0, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(filter);
    overtone.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.38);
    overtone.stop(now + 0.38);
  }

  public playSubtleClick(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public dispose(): void {
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
      } catch {
        // ignore already stopped
      }
      this.droneOsc = null;
    }
    if (this.droneSubOsc) {
      try {
        this.droneSubOsc.stop();
      } catch {
        // ignore already stopped
      }
      this.droneSubOsc = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}

export const orbitalSynth = new OrbitalSynthEngine();
