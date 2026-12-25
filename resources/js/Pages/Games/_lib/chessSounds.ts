import type { Move } from 'chess.js';
import { liveAudio, tone as damped } from './gameAudio';

const melodies = {
  start: [392, 523],
  joined: [523, 659, 784],
  message: [740, 988],
  check: [622, 830],
  promotion: [523, 659, 784, 1047],
  warning: [880, 660],
  undo: [494, 392],
  win: [523, 659, 784, 1047, 1319],
  loss: [440, 392, 330, 294],
  draw: [523, 392, 523],
} as const;
type Sound = keyof typeof melodies | 'move' | 'capture' | 'castle';

export function moveSound(move: Pick<Move, 'san' | 'promotion' | 'captured'>): Sound {
  if (move.san.endsWith('+')) return 'check';
  if (move.promotion) return 'promotion';
  if (move.san.startsWith('O-O')) return 'castle';
  return move.captured ? 'capture' : 'move';
}

// Original short sounds. The board uses layered, rapidly damped resonances
// while match events use a softer, slower bell envelope.
export function playChessSound(sound: Sound) {
  const audio = liveAudio();
  if (!audio) return;
  const tone = (hz: number, offset: number, duration: number, volume: number) =>
    damped(audio, audio.currentTime + offset, { hz, for: duration, volume });
  const tap = (hz: number, offset: number) => {
    tone(hz, offset, .11, .26);
    tone(hz * 2.71, offset, .065, .14);
    tone(hz * 5.34, offset, .031, .08);
    tone(hz * 8.19, offset, .026, .06);
  };
  if (sound === 'move' || sound === 'capture' || sound === 'castle') {
    tap(sound === 'capture' ? 485 : 360, 0);
    if (sound === 'capture') tap(205, .045);
    if (sound === 'castle') tap(290, .115);
    return;
  }
  const result = sound === 'win' || sound === 'loss' || sound === 'draw';
  if (sound === 'check' || sound === 'promotion') tap(330, 0);
  melodies[sound].forEach((hz, index) => {
    const offset = result ? .12 + index * .14 : index * .075;
    tone(hz, offset, result ? .78 : .29, sound === 'message' ? .05 : .095);
    tone(hz * 2, offset, .14, .016);
  });
}
