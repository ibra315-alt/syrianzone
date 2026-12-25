import type { GameResult } from '../_components/match/ResultCard';
import { bothNames, castName, toName } from './cast';
import type { MatchOutcome } from './scores';

/** Against the computer players, or two friends sharing the device. */
export type DuelMode = 'computer' | 'friend';

/** Who the reader has to beat, one after the other: Makdous, Hadi, Nour. */
export const RIVALS = [2, 1, 3] as const;

/** Everything about a run of games between two sides but the board («الأربعة تربح» and chess). */
export interface Sitting<Side> {
  mode: DuelMode;
  /** The side the reader plays against the computer. */
  human: Side;
  /** Which of the three sits across. */
  rival: number;
  /** Games won by each side: the reader's and the others', or the two friends'. */
  tally: readonly [number, number];
}

export const newSitting = <Side>(first: Side, mode: DuelMode = 'computer'): Sitting<Side> => ({ mode, human: first, rival: 0, tally: [0, 0] });

/** How a finished game ended for `side`; nobody won a draw. */
export function outcomeFor<Side>(winner: Side | null, side: Side): MatchOutcome {
  if (winner === null) return 'draw';
  return winner === side ? 'win' : 'loss';
}

/** The tally after a finished game; `first` is the side counted first between two friends. */
export function addResult<Side>({ mode, human, tally }: Sitting<Side>, winner: Side | null, first: Side): Sitting<Side>['tally'] {
  if (winner === null) return tally;
  return winner === (mode === 'computer' ? human : first) ? [tally[0] + 1, tally[1]] : [tally[0], tally[1] + 1];
}

/** The game after this one: whoever was beaten gives up the seat, and the reader takes the other side. `winner` is undefined for a game left unfinished. */
export function nextSitting<Side>(sitting: Sitting<Side>, winner: Side | null | undefined, other: Side): Sitting<Side> {
  if (sitting.mode === 'friend') return sitting;
  const beaten = winner === sitting.human;
  return { ...sitting, human: other, rival: beaten ? (sitting.rival + 1) % RIVALS.length : sitting.rival };
}

/** What the end of a game against the computer says, and the same game as the reader tells it to a friend. */
export function duelResult(slug: GameResult['slug'], { rival, tally }: Sitting<unknown>, outcome: MatchOutcome): { title: string; result: Omit<GameResult, 'streak'> } {
  const face = RIVALS[rival];
  const name = castName(face);
  const won = outcome === 'win';
  const all = won && rival === RIVALS.length - 1;
  const title = { win: all ? 'غلبت الكل!' : 'فزت!', loss: `الفوز ${toName(name)}`, draw: 'تعادل!' }[outcome];
  const headline = {
    win: all ? 'غلبتهم كلهم!' : `غلبت ${name}!`,
    loss: `الفوز ${toName(name)}`,
    draw: `تعادل بيني وبين ${name}`,
  }[outcome];
  return {
    title,
    result: {
      slug,
      won,
      headline,
      question: { win: 'مين بيغلبني؟', loss: 'مين بياخد بتاري؟', draw: 'مين بيكسر التعادل؟' }[outcome],
      sides: [
        { name: 'أنا', total: String(tally[0]), faces: [], mine: true, won: outcome !== 'loss' },
        { name: all ? bothNames(`${castName(RIVALS[0])}، ${castName(RIVALS[1])}`, name) : name, total: String(tally[1]), faces: all ? [...RIVALS] : [face], won: outcome !== 'win' },
      ],
    },
  };
}
