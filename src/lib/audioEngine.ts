import type { MediaItem } from '../types.ts';

interface EngineCallbacks {
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onEnded: () => void;
  onError?: () => void;
}

/**
 * Unified playback engine:
 * 1) Plays real HTTPS audio streams (iTunes music/audiobook previews & RSS podcast episodes) via HTML5 <audio>.
 * 2) Automatically synthesizes a calm, genre-tuned harmonic studio bed via Web Audio API when no stream URL
 *    is available or if the remote stream cannot be reached in the current environment.
 */
class CadenceAudioEngine {
  private audio: HTMLAudioElement;
  private callbacks: EngineCallbacks = {
    onTimeUpdate: () => {},
    onEnded: () => {},
  };

  private mode: 'html' | 'synth' = 'html';
  private volume = 0.8;
  private muted = false;
  private playbackRate = 1;
  private isPlaying = false;

  // Synth fallback state
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthTimer: number | null = null;
  private chordTimer: number | null = null;
  private activeOscs: OscillatorNode[] = [];
  private synthCurrentTime = 0;
  private synthDuration = 240;
  private synthLastTick = 0;
  private synthSeed = 0;
  private synthGenre = 'electronic';

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.volume = this.volume;

    this.audio.addEventListener('timeupdate', () => {
      if (this.mode !== 'html') return;
      const dur = Number.isFinite(this.audio.duration) && this.audio.duration > 0 ? this.audio.duration : 30;
      this.callbacks.onTimeUpdate(this.audio.currentTime, dur);
    });

    this.audio.addEventListener('loadedmetadata', () => {
      if (this.mode !== 'html') return;
      const dur = Number.isFinite(this.audio.duration) && this.audio.duration > 0 ? this.audio.duration : 30;
      this.callbacks.onTimeUpdate(this.audio.currentTime, dur);
    });

    this.audio.addEventListener('ended', () => {
      if (this.mode !== 'html') return;
      this.isPlaying = false;
      this.callbacks.onEnded();
    });
  }

  public setCallbacks(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    const effective = this.muted ? 0 : this.volume;
    this.audio.volume = effective;
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(effective * 0.22, this.audioCtx.currentTime, 0.04);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.setVolume(this.volume);
  }

  public setPlaybackRate(rate: number) {
    this.playbackRate = Math.max(0.5, Math.min(2.5, rate));
    this.audio.playbackRate = this.playbackRate;
  }

  public async loadAndPlay(item: MediaItem, startAtSec = 0): Promise<'html' | 'synth'> {
    this.stopSynth();
    this.audio.pause();

    const seed = Array.from(item.id).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    this.synthSeed = seed;
    this.synthGenre = (item.genre || item.mediaType).toLowerCase();
    this.synthDuration = Math.max(30, item.durationSec || 210);

    if (item.previewUrl && /^https:\/\//i.test(item.previewUrl)) {
      this.mode = 'html';
      this.audio.src = item.previewUrl;
      this.audio.playbackRate = this.playbackRate;
      this.audio.volume = this.muted ? 0 : this.volume;
      if (startAtSec > 0) {
        const seekOnReady = () => {
          if (Number.isFinite(this.audio.duration) && startAtSec < this.audio.duration) {
            this.audio.currentTime = startAtSec;
          }
          this.audio.removeEventListener('loadedmetadata', seekOnReady);
        };
        this.audio.addEventListener('loadedmetadata', seekOnReady);
      }

      try {
        await this.audio.play();
        this.isPlaying = true;
        return 'html';
      } catch {
        // Gracefully transition to ambient studio synthesis if remote audio is blocked
        this.mode = 'synth';
        this.synthCurrentTime = Math.min(startAtSec, this.synthDuration - 1);
        this.startSynth();
        return 'synth';
      }
    }

    this.mode = 'synth';
    this.synthCurrentTime = Math.min(startAtSec, this.synthDuration - 1);
    this.startSynth();
    return 'synth';
  }

  public async resume() {
    if (this.mode === 'html') {
      try {
        await this.audio.play();
        this.isPlaying = true;
      } catch {
        this.mode = 'synth';
        this.startSynth();
      }
    } else {
      this.startSynth();
    }
  }

  public pause() {
    this.isPlaying = false;
    if (this.mode === 'html') {
      this.audio.pause();
    } else {
      this.stopSynth();
    }
  }

  public seek(seconds: number) {
    if (this.mode === 'html') {
      const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : 30;
      const clamped = Math.max(0, Math.min(dur, seconds));
      this.audio.currentTime = clamped;
      this.callbacks.onTimeUpdate(clamped, dur);
    } else {
      const clamped = Math.max(0, Math.min(this.synthDuration, seconds));
      this.synthCurrentTime = clamped;
      this.callbacks.onTimeUpdate(clamped, this.synthDuration);
    }
  }

  public dispose() {
    this.pause();
    this.stopSynth();
    this.audio.src = '';
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.masterGain = null;
    }
  }

  private ensureAudioContext(): AudioContext | null {
    try {
      if (!this.audioCtx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.audioCtx = new AudioCtx();
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = (this.muted ? 0 : this.volume) * 0.22;
        this.masterGain.connect(this.audioCtx.destination);
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private getChordFrequencies(step: number): number[] {
    // Musical chord voicings keyed by media style & track seed
    const baseKeyOffset = this.synthSeed % 7;
    const semitones = [0, 2, 3, 5, 7, 8, 10][baseKeyOffset];
    const rootMult = Math.pow(2, semitones / 12);

    const jazzProgression = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
    ];

    const ambientProgression = [
      [130.81, 196.0, 293.66, 392.0], // Csus2
      [110.0, 164.81, 246.94, 329.63], // Asus2
      [146.83, 220.0, 329.63, 440.0], // Dsus2
      [98.0, 146.83, 220.0, 293.66], // Gsus2
    ];

    const spokenWarmBed = [
      [110.0, 164.81, 220.0], // soft low A drone
      [98.0, 146.83, 196.0],
      [130.81, 196.0, 261.63],
      [110.0, 164.81, 246.94],
    ];

    let bank = ambientProgression;
    if (this.synthGenre.includes('jazz') || this.synthGenre.includes('soul') || this.synthGenre.includes('r&b')) {
      bank = jazzProgression;
    } else if (this.synthGenre.includes('podcast') || this.synthGenre.includes('audiobook') || this.synthGenre.includes('documentary') || this.synthGenre.includes('history')) {
      bank = spokenWarmBed;
    }

    return bank[step % bank.length].map((f) => f * rootMult);
  }

  private playPadChord(step: number) {
    const ctx = this.ensureAudioContext();
    if (!ctx || !this.masterGain) return;

    this.activeOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    });
    this.activeOscs = [];

    const freqs = this.getChordFrequencies(step);
    const now = ctx.currentTime;
    const dur = this.synthGenre.includes('podcast') || this.synthGenre.includes('audiobook') ? 5.2 : 3.8;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.synthGenre.includes('electronic') ? 1150 : 720, now);
    filter.connect(this.masterGain);

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 1.5) * 4, now);

      const peak = idx === 0 ? 0.28 : 0.14 / Math.sqrt(idx + 1);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + 0.9);
      env.gain.exponentialRampToValueAtTime(peak * 0.6, now + dur - 1.1);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      env.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.05);
      this.activeOscs.push(osc);
    });
  }

  private startSynth() {
    this.stopSynth();
    this.isPlaying = true;
    this.synthLastTick = performance.now();
    this.callbacks.onTimeUpdate(this.synthCurrentTime, this.synthDuration);

    let step = Math.floor(this.synthCurrentTime / 4);
    this.playPadChord(step);

    this.chordTimer = window.setInterval(() => {
      if (!this.isPlaying) return;
      step += 1;
      this.playPadChord(step);
    }, 3600);

    this.synthTimer = window.setInterval(() => {
      if (!this.isPlaying) return;
      const now = performance.now();
      const dt = ((now - this.synthLastTick) / 1000) * this.playbackRate;
      this.synthLastTick = now;
      this.synthCurrentTime += dt;

      if (this.synthCurrentTime >= this.synthDuration) {
        this.synthCurrentTime = this.synthDuration;
        this.callbacks.onTimeUpdate(this.synthDuration, this.synthDuration);
        this.stopSynth();
        this.isPlaying = false;
        this.callbacks.onEnded();
        return;
      }

      this.callbacks.onTimeUpdate(this.synthCurrentTime, this.synthDuration);
    }, 250);
  }

  private stopSynth() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    this.activeOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    });
    this.activeOscs = [];
  }
}

export const audioEngine = new CadenceAudioEngine();
