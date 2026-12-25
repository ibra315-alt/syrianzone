import { murmured, plucked, rushed, struck, type Rushed, type Struck, type Vowel } from './samples';

// What the games are made of. Everything here is one touch of one material; what
// happens in a game is a few of them put together (`gameSounds`).

/** Things that are hit, at the pitch of their own size. */
const HIT = {
  /** A card meeting the cloth. */
  cloth: { hz: 128, modes: [[1, 1, 0.075], [1.9, 0.5, 0.045]], contact: { hz: 620, seconds: 0.022, level: 0.8 } },
  /** The table top under a knuckle or a flat hand. */
  board: {
    hz: 196,
    modes: [[1, 1, 0.11], [1.52, 0.7, 0.08], [2.41, 0.5, 0.055], [3.4, 0.32, 0.04], [5.2, 0.16, 0.025]],
    contact: { hz: 1_500, seconds: 0.011, level: 0.5 },
  },
  /** A small turned piece of wood. */
  wood: {
    hz: 610,
    modes: [[0.36, 0.5, 0.07], [1, 1, 0.075], [2.57, 0.5, 0.045], [4.64, 0.28, 0.03], [6.98, 0.15, 0.02]],
    contact: { hz: 3_200, seconds: 0.006, level: 0.5 },
  },
  /** A weighted chess piece on its felt, on an inlaid board. */
  chessman: {
    hz: 940,
    modes: [[0.19, 1, 0.085], [0.42, 0.45, 0.05], [1, 0.8, 0.045], [2.2, 0.42, 0.03], [3.9, 0.24, 0.02], [6.1, 0.1, 0.012]],
    contact: { hz: 2_500, seconds: 0.008, level: 0.45 },
  },
  /** A bead of coloured glass. */
  glass: {
    hz: 1_568,
    modes: [[1, 1, 0.34], [2.32, 0.5, 0.2], [4.25, 0.26, 0.11], [6.63, 0.12, 0.06]],
    contact: { hz: 6_200, seconds: 0.003, level: 0.3 },
  },
  /** A cowrie. */
  shell: {
    hz: 2_350,
    modes: [[1, 1, 0.055], [1.83, 0.7, 0.04], [2.95, 0.42, 0.026], [4.3, 0.2, 0.015]],
    contact: { hz: 5_200, seconds: 0.004, level: 0.6 },
  },
  /** The sweets tin. */
  tin: {
    hz: 740,
    modes: [[1, 1, 0.3], [1.47, 0.75, 0.26], [2.09, 0.65, 0.2], [2.56, 0.5, 0.16], [3.39, 0.45, 0.12], [4.6, 0.3, 0.09], [6.1, 0.18, 0.06]],
    contact: { hz: 4_500, seconds: 0.005, level: 0.45 },
  },
  /** A boiled sweet landing on another. */
  sweet: {
    hz: 1_180,
    modes: [[0.3, 0.55, 0.055], [1, 1, 0.045], [2.6, 0.45, 0.026], [4.9, 0.2, 0.014]],
    contact: { hz: 3_600, seconds: 0.005, level: 0.5 },
  },
  /** A copper pot in the kitchen of «برسيس». */
  copper: {
    hz: 523,
    modes: [[1, 1, 1.1], [1.51, 0.5, 0.8], [2.03, 0.5, 0.65], [2.74, 0.42, 0.45], [3.76, 0.26, 0.3], [5.1, 0.14, 0.18]],
    contact: { hz: 3_600, seconds: 0.005, level: 0.25 },
  },
  /** Two tea glasses touching. */
  teaGlass: {
    hz: 2_640,
    modes: [[1, 1, 0.6], [1.006, 0.6, 0.6], [2.35, 0.4, 0.3], [4.1, 0.18, 0.15]],
    contact: { hz: 7_000, seconds: 0.002, level: 0.2 },
  },
  /** The drum, in the middle and at its edge. */
  dum: {
    hz: 88,
    bend: 0.8,
    modes: [[1, 1, 0.3], [1.59, 0.5, 0.16], [2.14, 0.36, 0.11], [3.6, 0.2, 0.06]],
    contact: { hz: 850, seconds: 0.014, level: 0.35 },
  },
  tak: {
    hz: 430,
    modes: [[1, 0.8, 0.075], [1.59, 1, 0.06], [2.14, 0.7, 0.05], [2.65, 0.6, 0.045], [3.5, 0.4, 0.03]],
    contact: { hz: 3_400, seconds: 0.014, level: 0.9 },
  },
} satisfies Record<string, Struck>;

/** How long the recording of a fall is. */
export const FALL_S = 0.2;

/** Things that slide. */
const SLID = {
  /** One card leaving a hand or a pack. */
  flick: { from: 4_600, to: 1_900, q: 0.6, seconds: 0.055, rise: 0.14, grit: 0.5 },
  /** Four cards gathered up. */
  sweep: { from: 900, to: 3_000, q: 0.7, seconds: 0.27, rise: 0.45, grit: 0.35 },
  /** A page turned. */
  page: { from: 2_300, to: 5_200, q: 0.6, seconds: 0.19, rise: 0.55, grit: 0.6 },
  /** Woven cloth unrolled. */
  unroll: { from: 380, to: 1_050, q: 0.9, seconds: 0.7, rise: 0.5, grit: 0.8 },
  /** A lid along the rim of its tin. */
  lid: { from: 1_200, to: 2_900, q: 4.5, seconds: 0.45, rise: 0.35, grit: 0.7 },
  /** Something small falling past the front of the tin. */
  fall: { from: 2_600, to: 1_100, q: 1.8, seconds: FALL_S, rise: 0.85, grit: 0.3 },
  /** Felt over wood. */
  felt: { from: 700, to: 1_100, q: 0.8, seconds: 0.16, rise: 0.4, grit: 0.4 },
} satisfies Record<string, Rushed>;

/** Things that sing: `hz` is the pitch they are asked for. */
const SUNG = {
  /** A low pair of strings, and a short one for a phrase that moves. */
  oud: (hz: number) => plucked(hz, 1.5),
  bell: (hz: number) =>
    struck({
      hz,
      modes: [[1, 1, 1.1], [2, 0.22, 0.7], [2.76, 0.36, 0.55], [5.4, 0.14, 0.25]],
      contact: { hz: hz * 5, seconds: 0.004, level: 0.16 },
    }),
  /** A tooth of a music box. */
  tine: (hz: number) =>
    struck({
      hz,
      modes: [[1, 1, 0.8], [2.01, 0.12, 0.4], [6.27, 0.26, 0.1], [9.1, 0.1, 0.05]],
      contact: { hz: 5_200, seconds: 0.003, level: 0.22 },
    }),
} satisfies Record<string, (hz: number) => Float32Array<ArrayBuffer>>;

const VOWELS: readonly Vowel[] = [
  [700, 1_150],
  [330, 1_950],
  [380, 900],
  [520, 1_650],
];

export type Lead = keyof typeof SUNG;
export type Material = keyof typeof HIT | keyof typeof SLID | Lead | 'voice';

/** One recording, and how much faster than recorded it plays to come out at the pitch asked for. */
interface Take {
  key: string;
  rate: number;
  record: () => Float32Array<ArrayBuffer>;
}

/** Strings and bells are recorded four semitones apart at most: a recording played much faster no longer sounds like its own size. */
const NEAR = 3;

const isKey = <T extends object>(of: T, key: PropertyKey): key is keyof T => key in of;

/** The recording for a material at a pitch: its own, when none is asked for. For a voice, `kind` is the vowel. */
export function takeOf(material: Material, hz?: number, kind = 0): Take {
  if (isKey(HIT, material)) {
    const body: Struck = HIT[material];
    return { key: material, rate: (hz ?? body.hz) / body.hz, record: () => struck(body) };
  }
  if (isKey(SLID, material)) {
    const body: Rushed = SLID[material];
    return { key: material, rate: hz ? hz / body.from : 1, record: () => rushed(body) };
  }
  const pitch = hz ?? 220;
  if (material === 'voice') {
    // One throat for each speaker: their pitch is the recording's own, and a syllable only leans off it.
    const own = 2 ** (Math.round(Math.log2(pitch) * 4) / 4);
    return { key: `voice:${Math.round(own)}:${kind}`, rate: pitch / own, record: () => murmured(own, VOWELS[kind % VOWELS.length], 0.085) };
  }
  const recorded = 2 ** (Math.round(Math.log2(pitch) * NEAR) / NEAR);
  return { key: `${material}:${Math.round(recorded)}`, rate: pitch / recorded, record: () => SUNG[material](recorded) };
}
