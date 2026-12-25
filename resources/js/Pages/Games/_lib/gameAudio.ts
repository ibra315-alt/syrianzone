// The one audio context every game plays through, and its mute. No sound files:
// each sound is a few damped tones and bursts of noise (`gameSounds`, `chessSounds`).

/** From when only chess had sound; the choice people made then still holds, now for every game. */
const STORAGE_KEY = 'sz-chess-muted';

let context: AudioContext | undefined;
let muted = false;

export function loadMute(): boolean {
  try {
    muted = window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    // The preference still works for this tab without storage.
  }
  return muted;
}

export function setMute(value: boolean): void {
  muted = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
  } catch {
    // Storage can be disabled.
  }
  if (!muted) unlockAudio();
}

/** Browsers require a gesture. Reuse this context across Inertia navigation so
 * a game found asynchronously can still chime after the player taps Play. */
export function unlockAudio(): void {
  if (muted || typeof window === 'undefined' || !window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => undefined);
  } catch {
    // Audio support is optional. Visual and screen reader feedback stay on.
  }
}

/** Where a sound goes now, or null while muted or before the first gesture. */
export function liveAudio(): AudioContext | null {
  return context && !muted && context.state === 'running' ? context : null;
}

interface Tone {
  hz: number;
  /** Slide to this pitch by the end. */
  to?: number;
  for: number;
  volume: number;
  /** Seconds until it is at its loudest. */
  attack?: number;
}

/** One damped sine. */
export function tone(audio: BaseAudioContext, at: number, { hz, to, for: duration, volume, attack = 0.003 }: Tone): void {
  const oscillator = audio.createOscillator();
  oscillator.frequency.setValueAtTime(hz, at);
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
  oscillator.connect(envelope(audio, at, duration, volume, attack)).connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

interface Noise extends Tone {
  /** How narrow the band around `hz` is: 0.5 is air, 8 is a click with a pitch. */
  q: number;
}

let grain: AudioBuffer | undefined;

/** A burst of noise around one pitch: paper, cloth, wood on wood. */
export function noise(audio: BaseAudioContext, at: number, { hz, to, q, for: duration, volume, attack = 0.002 }: Noise): void {
  const source = audio.createBufferSource();
  source.buffer = grain ??= makeGrain(audio);
  source.loop = true;
  const band = audio.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = q;
  band.frequency.setValueAtTime(hz, at);
  if (to) band.frequency.exponentialRampToValueAtTime(to, at + duration);
  source.connect(band).connect(envelope(audio, at, duration, volume, attack)).connect(audio.destination);
  source.start(at, Math.random() * 0.4);
  source.stop(at + duration);
}

function envelope(audio: BaseAudioContext, at: number, duration: number, volume: number, attack: number): GainNode {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  return gain;
}

function makeGrain(audio: BaseAudioContext): AudioBuffer {
  const buffer = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
  buffer.getChannelData(0).set(Float32Array.from({ length: buffer.length }, () => Math.random() * 2 - 1));
  return buffer;
}
