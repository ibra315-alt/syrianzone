// Sounds worked out as numbers, one short recording each. There are no files to
// download and nothing here touches an audio context, so a test can measure them.

export const RATE = 44_100;

/** How many times quieter a mode is once it has rung for its time: 60 dB. */
const FADE = Math.log(1000);
/** Above this most speakers have nothing left to give. */
const TOP_HZ = 15_000;

/** Noise that comes out the same every time. */
function noiseFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 2 ** 31 - 1;
  };
}

/** One pass of a state-variable filter over noise: only a band around a pitch that may move. */
function band(length: number, seed: number, hz: (share: number) => number, q: number): Float32Array<ArrayBuffer> {
  const next = noiseFrom(seed);
  const out = new Float32Array(length);
  let [a, b, g] = [0, 0, 0];
  for (let i = 0; i < length; i++) {
    if (i % 32 === 0) g = Math.tan((Math.PI * Math.min(hz(i / length), TOP_HZ)) / RATE);
    const high = (next() - (1 / q + g) * a - b) / (1 + g / q + g * g);
    const middle = g * high + a;
    const low = g * middle + b;
    a = g * high + middle;
    b = g * middle + low;
    out[i] = middle;
  }
  return out;
}

/** As loud as a sample can be, and silent at its very end. */
function finished(samples: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const peak = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0) || 1;
  const tail = Math.min(samples.length, 220);
  return samples.map((x, i) => (x / peak) * Math.min(1, (samples.length - 1 - i) / tail));
}

/** How a thing rings: its pitch as a multiple of the lowest one, how loud, and for how many seconds. */
export type Mode = readonly [ratio: number, level: number, seconds: number];

export interface Struck {
  hz: number;
  modes: readonly Mode[];
  /** The touch itself, before anything rings: a burst of noise around a pitch. */
  contact: { hz: number; seconds: number; level: number };
  /** A skin is tighter just after it is hit: how much higher it starts. */
  bend?: number;
}

/** A thing that is hit: wood, glass, tin, shell, or the skin of a drum. */
export function struck({ hz, modes, contact, bend = 0 }: Struck): Float32Array<ArrayBuffer> {
  const length = Math.ceil(RATE * Math.max(contact.seconds, ...modes.map(([, , seconds]) => seconds)));
  const out = new Float32Array(length);
  for (const [ratio, level, seconds] of modes) {
    if (hz * ratio > TOP_HZ) continue;
    let phase = 0;
    for (let i = 0; i < Math.min(length, seconds * RATE); i++) {
      const t = i / RATE;
      out[i] += level * Math.sin(phase) * Math.exp((-FADE * t) / seconds);
      phase += (2 * Math.PI * hz * ratio * (1 + bend * Math.exp(-45 * t))) / RATE;
    }
  }
  const touch = band(Math.ceil(RATE * contact.seconds), hz | 1, () => contact.hz, 0.8);
  touch.forEach((x, i) => {
    out[i] += x * contact.level * 2 * Math.exp((-FADE * i) / touch.length);
  });
  return finished(out);
}

export interface Rushed {
  from: number;
  to: number;
  /** How narrow the band is: 0.5 is air, 3 is a slide with a pitch. */
  q: number;
  seconds: number;
  /** When it is loudest, as a share of its length. */
  rise: number;
  /** Small catches on the way: paper on paper, a lid along its rim. */
  grit?: number;
}

/** Air, paper or cloth: something that slides and is not hit. */
export function rushed({ from, to, q, seconds, rise, grit = 0 }: Rushed): Float32Array<ArrayBuffer> {
  const length = Math.ceil(RATE * seconds);
  const next = noiseFrom(length);
  let catches = 1;
  return finished(
    band(length, length + 7, (share) => from * (to / from) ** share, q).map((x, i) => {
      const share = i / length;
      if (i % 110 === 0) catches = 1 - grit * Math.abs(next());
      return x * catches * (share < rise ? (share / rise) ** 1.5 : ((1 - share) / (1 - rise)) ** 2);
    }),
  );
}

/** What of an oud's bowl is heard under its strings. */
const BOWL: readonly Mode[] = [
  [105, 0.5, 0.09],
  [196, 0.4, 0.07],
  [410, 0.22, 0.05],
];

/** A pair of strings tuned almost alike and plucked together, as on an oud: the quill meets one just before the other. */
export function plucked(hz: number, seconds: number): Float32Array<ArrayBuffer> {
  const length = Math.ceil(RATE * seconds);
  const out = new Float32Array(length);
  for (const [cents, late, level] of [
    [-2.5, 0, 1],
    [2.5, 0.006, 0.8],
  ]) {
    const period = RATE / (hz * 2 ** (cents / 1200)) - 0.5;
    const size = Math.floor(period);
    const between = period - size;
    // The string starts in the shape of the quill: noise, softened, and without the pitches that have a rest where it is plucked.
    const next = noiseFrom(size);
    const line = new Float32Array(size + 1);
    let soft = 0;
    for (let i = 0; i <= size; i++) line[i] = soft += 0.55 * (next() - soft);
    const quill = Math.max(1, Math.round(size * 0.17));
    const shape = line.map((x, i) => x - line[(i + quill) % (size + 1)]);
    const keep = Math.exp(-FADE / (hz * seconds));
    const start = Math.round(late * RATE);
    let [at, last] = [0, 0];
    for (let i = start; i < length; i++) {
      const after = shape[(at + 1) % (size + 1)];
      const x = after + between * (shape[at] - after);
      const y = keep * 0.5 * (x + last);
      last = x;
      shape[at] = y;
      at = (at + 1) % (size + 1);
      out[i] += y * level;
    }
  }
  const bowl = struck({ hz: 1, modes: BOWL, contact: { hz: 2400, seconds: 0.008, level: 0.5 } });
  const strings = finished(out);
  bowl.forEach((x, i) => {
    if (i < length) strings[i] += x * 0.28;
  });
  return finished(strings);
}

/** The mouth: where the two loudest bands of a vowel are. */
export type Vowel = readonly [first: number, second: number];

/** One syllable of somebody mumbling; no words, only who it is. */
export function murmured(hz: number, [first, second]: Vowel, seconds: number): Float32Array<ArrayBuffer> {
  const length = Math.ceil(RATE * seconds);
  const out = new Float32Array(length);
  for (const [formant, level, q] of [
    [first, 1, 7],
    [second, 0.5, 9],
    [2_700, 0.16, 8],
  ]) {
    const g = Math.tan((Math.PI * formant) / RATE);
    let [a, b, phase] = [0, 0, 0];
    for (let i = 0; i < length; i++) {
      phase = (phase + hz / RATE) % 1;
      // The throat opens slowly and shuts fast.
      const throat = phase < 0.6 ? Math.sin((Math.PI * phase) / 0.6) ** 2 : 0;
      const high = (throat - 0.3 - (1 / q + g) * a - b) / (1 + g / q + g * g);
      const middle = g * high + a;
      const low = g * middle + b;
      a = g * high + middle;
      b = g * middle + low;
      out[i] += middle * level;
    }
  }
  return finished(out.map((x, i) => x * Math.sin((Math.PI * i) / length) ** 0.7));
}
