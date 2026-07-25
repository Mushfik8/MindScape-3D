/**
 * Every sound in MindScape 3D is synthesized at runtime via the Web Audio
 * API — there is not a single .mp3/.ogg file in the project. That's a
 * deliberate choice, not a placeholder:
 *  - Zero bytes of audio assets helps enormously with the "APK under 80MB"
 *    budget, since even a modest music loop plus a dozen SFX easily runs
 *    several MB of compressed audio.
 *  - It's instantly available offline with no loading/decoding step,
 *    which matters on the very first launch before anything's cached.
 *  - No licensing surface at all for "relaxing ambient soundtrack".
 *
 * Swapping in real composed music later is still easy and doesn't touch
 * any call site: implement the same public methods against
 * `<audio>`/Howler-loaded files from `public/audio/`, keep the class name,
 * and everything that calls `audioManager.playX()` keeps working.
 */

interface WebkitWindow {
  webkitAudioContext?: typeof AudioContext;
}

interface ToneOptions {
  type?: OscillatorType;
  gain?: number;
  delay?: number;
}

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientStop: (() => void) | null = null;
  private musicVolume = 0.35;
  private sfxVolume = 0.7;
  private muted = false;

  /** Must be called from within a user-gesture handler (tap) — mobile
   *  browsers refuse to start an AudioContext otherwise. Safe to call
   *  repeatedly; only the first call does anything. */
  init(): void {
    if (this.ctx) return;
    const AudioContextCtor: typeof AudioContext | undefined =
      typeof AudioContext !== 'undefined' ? AudioContext : (window as unknown as WebkitWindow).webkitAudioContext;
    if (!AudioContextCtor) return;

    const ctx = new AudioContextCtor();
    this.ctx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : 1;
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    const musicGain = ctx.createGain();
    musicGain.gain.value = this.musicVolume;
    musicGain.connect(masterGain);
    this.musicGain = musicGain;

    const sfxGain = ctx.createGain();
    sfxGain.gain.value = this.sfxVolume;
    sfxGain.connect(masterGain);
    this.sfxGain = sfxGain;
  }

  resume(): void {
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain) this.masterGain.gain.value = muted ? 0 : 1;
  }

  setMusicVolume(v: number): void {
    this.musicVolume = v;
    if (this.musicGain) this.musicGain.gain.value = v;
  }

  setSfxVolume(v: number): void {
    this.sfxVolume = v;
    if (this.sfxGain) this.sfxGain.gain.value = v;
  }

  private playTone(freq: number, duration: number, opts: ToneOptions = {}): void {
    if (!this.ctx || !this.sfxGain) return;
    const { type = 'sine', gain = 0.22, delay = 0 } = opts;
    const t0 = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    const envelope = this.ctx.createGain();
    envelope.gain.setValueAtTime(0, t0);
    envelope.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(envelope);
    envelope.connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  playTap(): void {
    this.playTone(660, 0.08, { gain: 0.16 });
  }

  playSwipe(): void {
    this.playTone(420, 0.12, { gain: 0.13 });
  }

  playRotate(): void {
    this.playTone(540, 0.07, { type: 'triangle', gain: 0.15 });
  }

  playError(): void {
    this.playTone(190, 0.16, { type: 'triangle', gain: 0.14 });
  }

  playSuccess(): void {
    this.playTone(523.25, 0.16, { gain: 0.2 });
    this.playTone(659.25, 0.16, { gain: 0.2, delay: 0.07 });
    this.playTone(783.99, 0.22, { gain: 0.22, delay: 0.14 });
  }

  playCoin(): void {
    this.playTone(988, 0.08, { type: 'square', gain: 0.09 });
    this.playTone(1318.5, 0.13, { type: 'square', gain: 0.09, delay: 0.05 });
  }

  playStarPop(): void {
    this.playTone(1046.5, 0.14, { gain: 0.2 });
  }

  playWin(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => this.playTone(freq, 0.35, { gain: 0.22, delay: i * 0.09 }));
  }

  playButtonTap(): void {
    this.playTone(740, 0.05, { type: 'sine', gain: 0.12 });
  }

  /** A slow four-note pad with a gently sweeping lowpass filter — the
   *  "relaxing ambient soundtrack," generated rather than licensed. */
  startAmbient(): void {
    if (!this.ctx || !this.musicGain || this.ambientStop) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [130.81, 164.81, 196.0, 246.94]; // C3 E3 G3 B3 — calm major-7th pad

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.connect(this.musicGain);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);

    const oscillators: OscillatorNode[] = [];
    const gains: GainNode[] = [];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = i % 2 === 0 ? -4 : 4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.05, now + 2.5 + i * 0.4);

      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      oscillators.push(osc);
      gains.push(g);
    });

    this.ambientStop = () => {
      const stopAt = ctx.currentTime + 0.6;
      gains.forEach((g) => g.gain.linearRampToValueAtTime(0, stopAt));
      oscillators.forEach((o) => o.stop(stopAt + 0.1));
      lfo.stop(stopAt + 0.1);
    };
  }

  stopAmbient(): void {
    this.ambientStop?.();
    this.ambientStop = null;
  }
}

export const audioManager = new AudioManager();
