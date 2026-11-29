export interface RoomSoundscapeProfile {
  roomId: string;
  rootHz: number;
  fifthHz: number;
  colorHz: number;
  filterCutoffHz: number;
  lfoRateHz: number;
  detuneCents: number;
  chimeHz: number;
}

const ROOM_ACOUSTICS: Record<string, Omit<RoomSoundscapeProfile, "roomId">> = {
  r1: {
    rootHz: 65.41, // C2
    fifthHz: 98.0, // G2
    colorHz: 196.0, // G3
    filterCutoffHz: 520,
    lfoRateHz: 0.14,
    detuneCents: 6,
    chimeHz: 523.25, // C5
  },
  r2: {
    rootHz: 73.42, // D2
    fifthHz: 110.0, // A2
    colorHz: 220.0, // A3
    filterCutoffHz: 640,
    lfoRateHz: 0.17,
    detuneCents: 8,
    chimeHz: 587.33, // D5
  },
  r3: {
    rootHz: 82.41, // E2
    fifthHz: 123.47, // B2
    colorHz: 246.94, // B3
    filterCutoffHz: 760,
    lfoRateHz: 0.21,
    detuneCents: 9,
    chimeHz: 659.25, // E5
  },
  integrations: {
    rootHz: 87.31, // F2
    fifthHz: 130.81, // C3
    colorHz: 261.63, // C4
    filterCutoffHz: 880,
    lfoRateHz: 0.26,
    detuneCents: 10,
    chimeHz: 698.46, // F5
  },
  r4: {
    rootHz: 98.0, // G2
    fifthHz: 146.83, // D3
    colorHz: 293.66, // D4
    filterCutoffHz: 720,
    lfoRateHz: 0.19,
    detuneCents: 7,
    chimeHz: 783.99, // G5
  },
  r5: {
    rootHz: 110.0, // A2 (Neural / UV)
    fifthHz: 164.81, // E3
    colorHz: 329.63, // E4
    filterCutoffHz: 980,
    lfoRateHz: 0.31,
    detuneCents: 12,
    chimeHz: 880.0, // A5
  },
  r6: {
    rootHz: 55.0, // A1 (Subterranean Kernel)
    fifthHz: 82.41, // E2
    colorHz: 164.81, // E3
    filterCutoffHz: 410,
    lfoRateHz: 0.11,
    detuneCents: 4,
    chimeHz: 440.0, // A4
  },
  r7: {
    rootHz: 123.47, // B2 (Ascending Stairs)
    fifthHz: 185.0, // F#3
    colorHz: 369.99, // F#4
    filterCutoffHz: 840,
    lfoRateHz: 0.23,
    detuneCents: 9,
    chimeHz: 987.77, // B5
  },
  r8: {
    rootHz: 65.41, // C2 (Horizon / Resolution)
    fifthHz: 130.81, // C3
    colorHz: 261.63, // C4
    filterCutoffHz: 690,
    lfoRateHz: 0.13,
    detuneCents: 6,
    chimeHz: 1046.5, // C6
  },
};

export function computeRoomSoundscapeProfile(
  roomId: string,
  scrollProgress = 0,
): RoomSoundscapeProfile {
  const spec = ROOM_ACOUSTICS[roomId] ?? ROOM_ACOUSTICS.r1;
  const p = Math.min(1, Math.max(0, scrollProgress));
  // Subtle continuous spectral tilt across scroll depth
  const filterBoost = Math.round(Math.sin(p * Math.PI) * 140);
  return {
    roomId: roomId in ROOM_ACOUSTICS ? roomId : "r1",
    ...spec,
    filterCutoffHz: spec.filterCutoffHz + filterBoost,
  };
}

export class SpatialSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private padOscA: OscillatorNode | null = null;
  private padOscB: OscillatorNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private enabled = false;
  private disposed = false;
  private lastRoomId = "r1";

  private ensureContext(): boolean {
    if (this.disposed) return false;
    if (this.ctx) return true;
    const AudioCtx =
      typeof window !== "undefined"
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 4;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      filter.Q.value = 1.4;

      // Subtle architectural space echo
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.28;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.24;
      const delayMix = ctx.createGain();
      delayMix.gain.value = 0.22;

      const subOsc = ctx.createOscillator();
      subOsc.type = "sine";
      subOsc.frequency.value = 65.41;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.42;

      const padOscA = ctx.createOscillator();
      padOscA.type = "triangle";
      padOscA.frequency.value = 98.0;
      padOscA.detune.value = -6;

      const padOscB = ctx.createOscillator();
      padOscB.type = "sine";
      padOscB.frequency.value = 196.0;
      padOscB.detune.value = 6;

      const padGain = ctx.createGain();
      padGain.gain.value = 0.26;

      const lfoOsc = ctx.createOscillator();
      lfoOsc.type = "sine";
      lfoOsc.frequency.value = 0.14;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;

      lfoOsc.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      subOsc.connect(subGain);
      subGain.connect(filter);

      padOscA.connect(padGain);
      padOscB.connect(padGain);
      padGain.connect(filter);

      filter.connect(compressor);
      filter.connect(delay);
      delay.connect(delayFeedback);
      delayFeedback.connect(delay);
      delay.connect(delayMix);
      delayMix.connect(compressor);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      subOsc.start();
      padOscA.start();
      padOscB.start();
      lfoOsc.start();

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.filter = filter;
      this.subOsc = subOsc;
      this.padOscA = padOscA;
      this.padOscB = padOscB;
      this.lfoOsc = lfoOsc;
      this.lfoGain = lfoGain;
      return true;
    } catch {
      return false;
    }
  }

  public setEnabled(next: boolean, roomId: string, scrollProgress: number): void {
    this.enabled = next;
    if (!next) {
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
      }
      return;
    }

    if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    this.updateRoom(roomId, scrollProgress, false);
    this.masterGain.gain.setTargetAtTime(0.18, this.ctx.currentTime, 0.35);
    this.triggerRoomChime(roomId);
  }

  public updateRoom(roomId: string, scrollProgress: number, chimeOnChange = true): void {
    if (!this.enabled || !this.ctx) return;
    const profile = computeRoomSoundscapeProfile(roomId, scrollProgress);
    const now = this.ctx.currentTime;

    this.subOsc?.frequency.setTargetAtTime(profile.rootHz, now, 0.45);
    this.padOscA?.frequency.setTargetAtTime(profile.fifthHz, now, 0.45);
    this.padOscA?.detune.setTargetAtTime(-profile.detuneCents, now, 0.45);
    this.padOscB?.frequency.setTargetAtTime(profile.colorHz, now, 0.45);
    this.padOscB?.detune.setTargetAtTime(profile.detuneCents, now, 0.45);
    this.filter?.frequency.setTargetAtTime(profile.filterCutoffHz, now, 0.5);
    this.lfoOsc?.frequency.setTargetAtTime(profile.lfoRateHz, now, 0.5);

    if (chimeOnChange && roomId !== this.lastRoomId) {
      this.triggerRoomChime(roomId);
    }
    this.lastRoomId = roomId;
  }

  public triggerRoomChime(roomId: string): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const profile = computeRoomSoundscapeProfile(roomId, 0);
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(profile.chimeHz, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  public triggerInteractionPing(index: number, accent: "sg" | "uv" = "sg"): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25];
    const baseFreq = scale[Math.abs(index) % scale.length] * (accent === "uv" ? 1.122 : 1.0);
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = accent === "uv" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public dispose(): void {
    this.disposed = true;
    this.enabled = false;
    try {
      this.subOsc?.stop();
      this.padOscA?.stop();
      this.padOscB?.stop();
      this.lfoOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore Web Audio cleanup errors if context already closed
    }
    this.ctx = null;
    this.masterGain = null;
    this.filter = null;
    this.subOsc = null;
    this.padOscA = null;
    this.padOscB = null;
    this.lfoOsc = null;
    this.lfoGain = null;
  }
}
