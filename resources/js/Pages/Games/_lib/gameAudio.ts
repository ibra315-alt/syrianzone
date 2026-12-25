import { RATE } from './samples';
import { takeOf, type Material } from './soundBank';
import type { Room } from './soundWorlds';

// The one audio context every game plays through, its room and its mute. There
// are no sound files: every recording is worked out here, once (`soundBank`).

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

/** One touch of one material. */
export interface Note {
  material: Material;
  /** How loud, 0 to 1. */
  gain: number;
  /** Seconds after the sound begins. */
  at: number;
  hz?: number;
  /** Where on the table, −1 left to 1 right. */
  pan?: number;
  /** For a voice: which vowel. */
  kind?: number;
}

/** A phone's speaker is small: the whole table is turned up, and the limiter holds the few loudest. */
const LOUD = 1.7;

/** Everything leaves through here: straight, and by way of the room. */
interface Desk {
  dry: AudioNode;
  echo: ConvolverNode;
  level: GainNode;
  room: Room | null;
}
const desks = new WeakMap<BaseAudioContext, Desk>();

function deskOf(audio: BaseAudioContext, room: Room): Desk {
  const desk = desks.get(audio) ?? makeDesk(audio);
  if (desk.room !== room) {
    desk.echo.buffer = echoOf(audio, room);
    desk.level.gain.value = room.level;
    desk.room = room;
  }
  return desk;
}

function makeDesk(audio: BaseAudioContext): Desk {
  // Many sounds at once are held back together instead of crackling.
  const limit = audio.createDynamicsCompressor();
  limit.threshold.value = -9;
  limit.knee.value = 8;
  limit.ratio.value = 8;
  limit.attack.value = 0.002;
  limit.release.value = 0.14;
  limit.connect(audio.destination);
  const dry = audio.createGain();
  dry.gain.value = LOUD;
  dry.connect(limit);
  const echo = audio.createConvolver();
  const level = audio.createGain();
  dry.connect(echo).connect(level).connect(limit);
  const desk: Desk = { dry, echo, level, room: null };
  desks.set(audio, desk);
  return desk;
}

/** A room as it answers one clap: noise that dies away, the high pitches first, and differently in each ear. */
function echoOf(audio: BaseAudioContext, { seconds, hz }: Room): AudioBuffer {
  const length = Math.ceil(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(2, length, audio.sampleRate);
  for (let ear = 0; ear < 2; ear++) {
    const out = buffer.getChannelData(ear);
    let soft = 0;
    for (let i = Math.round(audio.sampleRate * (0.008 + ear * 0.003)); i < length; i++) {
      const share = i / length;
      const open = 1 - Math.exp((-2 * Math.PI * hz * (1 - 0.7 * share)) / audio.sampleRate);
      soft += open * (Math.random() * 2 - 1 - soft);
      out[i] = soft * Math.exp(-6.9 * share);
    }
  }
  return buffer;
}

const recordings = new Map<string, AudioBuffer>();

/** Play the notes of one sound, all `gain` times as loud. */
export function playNotes(audio: BaseAudioContext, notes: readonly Note[], room: Room, at: number, gain = 1): void {
  const desk = deskOf(audio, room);
  for (const note of notes) {
    const { key, rate, record } = takeOf(note.material, note.hz, note.kind);
    let buffer = recordings.get(key);
    if (!buffer) {
      const samples = record();
      buffer = audio.createBuffer(1, samples.length, RATE);
      buffer.copyToChannel(samples, 0);
      recordings.set(key, buffer);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const loud = audio.createGain();
    loud.gain.value = note.gain * gain;
    source.connect(loud);
    if (note.pan && audio.createStereoPanner) {
      const pan = audio.createStereoPanner();
      pan.pan.value = note.pan;
      loud.connect(pan).connect(desk.dry);
    } else {
      loud.connect(desk.dry);
    }
    source.start(at + note.at);
  }
}
