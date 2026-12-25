// A Trix opponent. Two jobs: pick a contract when it owns the kingdom, and play
// a card under whichever contract is running. The avoidance contracts share one
// policy — duck the trick, shed the contract's penalty card onto someone else —
// and the التركس contract has its own, aiming to empty the hand fast.
//
// `teams` (the شراكة mode) is what the partner-awareness is for: a partner who
// is already winning the trick is spared rather than fed a penalty card.

import type { Card } from '@/Domain/games/cards';
import { groupBySuit, highest, lowest, power } from './cardGames/hand';
import { hasSuit, trickWinner, type Seat } from './cardGames/trick';
import { isPenalty, legalPlays, TRIX_PLAYERS, type Contract, type TrixDeal, type TrixOptions } from './trix';

type AvoidDeal = Exclude<TrixDeal, { contract: 'trix' }>;
type ShedDeal = Extract<TrixDeal, { contract: 'trix' }>;

const partnerOf = (seat: Seat): Seat => (seat + 2) % TRIX_PLAYERS;

/** The card to play, or null when there is nothing to do but pass (التركس only). */
export function choosePlay(deal: TrixDeal, seat: Seat, options: TrixOptions): Card | null {
  const legal = legalPlays(deal, seat);
  if (legal.length === 0) return null;

  if (deal.contract === 'trix') return shedPlay(deal, legal);
  if (deal.round.trick.length === 0) return leadAvoid(legal, deal.contract);
  return followAvoid(deal, seat, legal, options.teams);
}

function leadAvoid(legal: Card[], contract: Contract): Card {
  const safe = legal.filter((card) => !isPenalty(card, contract));
  return lowest(safe.length > 0 ? safe : legal);
}

function followAvoid(deal: AvoidDeal, seat: Seat, legal: Card[], teams: boolean): Card {
  const { round, contract } = deal;
  const led = round.trick[0].card.suit;
  const current = trickWinner(round.trick, null);

  if (!hasSuit(round.hands[seat], led)) {
    if (teams && current.seat === partnerOf(seat)) return lowest(legal);
    const penalties = legal.filter((card) => isPenalty(card, contract));
    return penalties.length > 0 ? highest(penalties) : highest(legal);
  }

  const ducks = legal.filter((card) => !(card.suit === led && power(card) > power(current.card)));
  return lowest(ducks.length > 0 ? ducks : legal);
}

function shedPlay(deal: ShedDeal, legal: Card[]): Card {
  const groups = groupBySuit(deal.hands[deal.turn]);
  return legal
    .toSorted((a, b) => groups[b.suit].length - groups[a.suit].length || power(b) - power(a))[0];
}

/** The contract the kingdom holder should name for this hand. */
export function chooseContractFor(hands: Card[][], seat: Seat, remaining: Contract[]): Contract {
  return remaining.toSorted((a, b) => fit(hands[seat], b) - fit(hands[seat], a))[0];
}

/** What the thirteen cards of an ordinary hand add up to. */
const ORDINARY_HAND = 104;

/**
 * The points a hand is likely to bring its king over an ordinary hand under the
 * same contract, so a contract that always costs and one that always pays can be
 * compared. Measured over 24,000 deals played out by this file's own players: low
 * cards duck, a queen in the hand is one more to lose, diamonds and شيخ الكبة in
 * the hand can be thrown on somebody else, and the twos and threes go down last
 * in التركس. app/Support/Cards/TrixAi.php has the same numbers.
 */
export function fit(hand: Card[], contract: Contract): number {
  const above = hand.reduce((sum, card) => sum + power(card), 0) - ORDINARY_HAND;

  switch (contract) {
    case 'queens':
      return -0.85 * above - 5 * (hand.filter((card) => card.rank === 12).length - 1);
    case 'diamonds':
      return -1.35 * above + 5 * (hand.filter((card) => card.suit === 'D').length - 3.25);
    case 'tricks':
      return -2 * above;
    case 'kingOfHearts':
      return -0.7 * above + (hand.some((card) => card.id === 'H13') ? 13.5 : -4.5);
    default:
      return 32 * (2 - hand.filter((card) => power(card) <= 3).length);
  }
}
