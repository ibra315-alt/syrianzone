import { liveAudio, noise, tone } from './gameAudio';

// What the games sound like: paper, wood, shells and one plucked string. Every
// sound is short and quiet enough to hear a hundred times in a match.

/** The Rast scale above a root, in cents: its third and seventh sit between the piano's keys. */
const RAST = [0, 200, 350, 500, 700, 900, 1050];
const ROOT_HZ = 261.6;

/** The pitch of a degree of the scale; degree 7 is the root an octave up. */
export function rast(degree: number): number {
  const octave = Math.floor(degree / RAST.length);
  return ROOT_HZ * 2 ** (octave + RAST[degree - octave * RAST.length] / 1200);
}

type Draw = (audio: BaseAudioContext, at: number, value: number) => void;

/** A plucked string: a bright start that settles on its note. */
const pluck: (audio: BaseAudioContext, at: number, hz: number, volume: number) => void = (audio, at, hz, volume) => {
  noise(audio, at, { hz: hz * 6, q: 1.2, for: 0.025, volume: volume * 0.7 });
  [1, 2, 3, 4].forEach((partial) => tone(audio, at, { hz: hz * partial, for: 0.9 / partial, volume: volume / partial ** 1.5 }));
};

/** Wood on wood, higher for a smaller piece. */
const knock: (audio: BaseAudioContext, at: number, hz: number, volume: number) => void = (audio, at, hz, volume) => {
  noise(audio, at, { hz: hz * 5, q: 1.5, for: 0.03, volume: volume * 0.8 });
  tone(audio, at, { hz, for: 0.11, volume });
  tone(audio, at, { hz: hz * 2.71, for: 0.06, volume: volume * 0.5 });
};

/** Several plucks, one after the other. */
const phrase = (degrees: number[], step: number, volume: number): Draw => (audio, at) =>
  degrees.forEach((degree, i) => pluck(audio, at + i * step, rast(degree), volume));

const card: Draw = (audio, at) => {
  noise(audio, at, { hz: 2600, to: 900, q: 0.7, for: 0.075, volume: 0.5 });
  tone(audio, at + 0.012, { hz: 170, to: 90, for: 0.08, volume: 0.28 });
};

const SOUNDS = {
  /** A card put down on the table. */
  card,
  /** A hand dealt: a run of cards off the pack. */
  deal: (audio, at) => {
    for (let i = 0; i < 9; i++) noise(audio, at + i * 0.052, { hz: 3000 + (i % 3) * 350, q: 1, for: 0.045, volume: 0.34 });
  },
  /** A finished trick swept off to whoever took it. */
  sweep: (audio, at) => noise(audio, at, { hz: 700, to: 2600, q: 0.8, for: 0.26, volume: 0.32, attack: 0.09 }),
  /** Something said at the table: a bid, a pass a step lower. */
  bid: (audio, at) => knock(audio, at, 392, 0.2),
  pass: (audio, at) => knock(audio, at, 233, 0.16),
  /** The trump or the contract is named. */
  named: phrase([0, 4], 0.1, 0.13),
  /** Online: your turn has come. */
  turn: phrase([4, 7], 0.12, 0.1),
  /** Online: the last seconds of your turn. */
  late: phrase([4, 4], 0.16, 0.12),
  /** Six cowries thrown on a cloth, each settling in its own time. */
  shells: (audio, at) => {
    for (let i = 0; i < 11; i++) {
      const time = at + 0.04 + 0.5 * (i / 11) ** 1.6 + Math.random() * 0.03;
      const fade = 1 - i / 14;
      noise(audio, time, { hz: 2300 + Math.random() * 1900, q: 6, for: 0.04, volume: 1.2 * fade });
      tone(audio, time, { hz: 1500 + Math.random() * 900, for: 0.03, volume: 0.12 * fade });
    }
  },
  /** One die tumbling to a stop. */
  dice: (audio, at) => [0, 0.09, 0.17, 0.24, 0.29, 0.33].forEach((time, i) => knock(audio, at + time, 520 + (i % 2) * 140, 0.2 - i * 0.026)),
  /** A piece moves one square; `value` counts the squares, each a little higher. */
  step: (audio, at, value) => knock(audio, at, 330 * 1.035 ** Math.min(value, 14), 0.15),
  /** A piece is taken. */
  capture: (audio, at) => {
    knock(audio, at, 260, 0.26);
    tone(audio, at + 0.05, { hz: 420, to: 130, for: 0.24, volume: 0.16 });
  },
  /** A piece is home. */
  home: phrase([4, 5, 7], 0.08, 0.12),
  /** A disc falls into its column; `value` is how many rows it falls. */
  drop: (audio, at, value) => {
    const land = 0.09 + Math.max(value, 1) * 0.035;
    noise(audio, at, { hz: 1500, to: 600, q: 1.5, for: land, volume: 0.1, attack: land * 0.7 });
    knock(audio, at + land, 220, 0.26);
    knock(audio, at + land + 0.085, 240, 0.09);
  },
  /** Tiles slide without meeting. */
  slide: (audio, at) => noise(audio, at, { hz: 500, to: 900, q: 0.9, for: 0.09, volume: 0.2, attack: 0.03 }),
  /** Two tiles become one; `value` climbs the scale with the tile. */
  merge: (audio, at, value) => pluck(audio, at, rast(value), 0.15),
  /** A win: up the Rast scale and home. */
  win: phrase([0, 2, 4, 5, 6, 7], 0.115, 0.16),
  loss: phrase([4, 3, 2, 0], 0.17, 0.1),
  draw: phrase([4, 2, 4], 0.16, 0.1),
} satisfies Record<string, Draw>;

export type GameSound = keyof typeof SOUNDS;
export const GAME_SOUNDS = Object.keys(SOUNDS) as GameSound[];

/** Draw a sound into any audio context, so a check can listen to it without a speaker. */
export const drawSound = (audio: BaseAudioContext, sound: GameSound, at = 0, value = 0): void => (SOUNDS[sound] as Draw)(audio, at, value);

/** What is also felt in the hand, on a phone that can: milliseconds on, off, on. Only what concerns whoever holds it. */
const TOUCH: Partial<Record<GameSound, number[]>> = {
  turn: [14],
  late: [30, 60, 30],
  capture: [28],
  home: [12, 50, 12],
  win: [18, 60, 18, 60, 45],
};

/** Two parts of a page may ask for the same sound for the same event. */
const REPEAT_S = 0.03;
const last = new Map<GameSound, number>();

/** Play a sound now; silent while muted, or before the player has touched the page. */
export function playSound(sound: GameSound, value = 0): void {
  const audio = liveAudio();
  if (!audio || audio.currentTime - (last.get(sound) ?? -1) < REPEAT_S) return;
  last.set(sound, audio.currentTime);
  drawSound(audio, sound, audio.currentTime, value);
  const touch = TOUCH[sound];
  if (touch && 'vibrate' in navigator) navigator.vibrate(touch);
}
