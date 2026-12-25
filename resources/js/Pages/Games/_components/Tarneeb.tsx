import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SUIT_NAME_AR, cardName, type Card, type Suit } from '@/Domain/games/cards';
import SuitMark from '@/Domain/games/SuitMark';
import { applyRound, createMatch, isMatchOver, type MatchState } from '../_lib/cardGames/match';
import { power } from '../_lib/cardGames/hand';
import { readStats, recordMatch, type MatchStats } from '../_lib/scores';
import { readLargeCards, writeLargeCards } from '../_lib/cardDisplay';
import {
  DEFAULT_TARNEEB,
  TARNEEB_HAND,
  TARNEEB_PLAYERS,
  TARNEEB_TEAMS,
  bid,
  chooseTrump as engineChooseTrump,
  createRound,
  isRedeal,
  legalBids,
  legalPlays,
  pass,
  playCard,
  scoreRound,
  teamOf,
  type TarneebRound,
} from '../_lib/tarneeb';
import { chooseBid, choosePlay, chooseTrump } from '../_lib/tarneebAi';
import Bidding from './table/Bidding';
import { CardGhost, SEAT_POSITIONS, TableHand, TableSeat } from './table/TableParts';
import TableMenu from './table/TableMenu';
import TableTrick from './table/TableTrick';
import TrickBar from './table/TrickBar';
import TrumpPicker from './table/TrumpPicker';
import WinBurst from './table/WinBurst';
import { useCardFlight } from '../_lib/cardFlight';
import { useSoundOn } from '../_lib/useSoundOn';
import { useSweep } from '../_lib/useSweep';
import { useCardDrag } from '../_lib/useCardDrag';
import { useFocusRescue } from '../_lib/useFocusRescue';
import { cn } from '@/Lib/utils';
import './table.css';

/** Seat 0 is the player; 1 on the right, 2 opposite (the partner), 3 on the left: a turn passes to the right. */
const HUMAN = 0;
const SEAT_NAMES = ['أنت', 'يمينك', 'شريكك', 'يسارك'];
/** The seats said as "from …", since "أنت" has no such form ("من أنت" is wrong). */
const SEAT_FROM = ['منك', 'من يمينك', 'من شريكك', 'من يسارك'];
/** Black and red take turns, so two suits never run into each other in the hand. */
const SUIT_ORDER: Record<Suit, number> = { S: 0, H: 1, C: 2, D: 3 };
const SUITS: Suit[] = ['S', 'H', 'C', 'D'];
/** How long an AI seat "thinks" before acting, so the table is followable. */
const AI_DELAY = 750;

/** "X took the trick", with the second person for the player. */
const TOOK_TRICK = ['الأكلة لك', 'الأكلة ليمينك', 'الأكلة لشريكك', 'الأكلة ليسارك'];

const allPlays = (round: TarneebRound) => [...round.history.flatMap((trick) => trick.plays), ...round.trick];

/**
 * What changed at the table since the last state, as one sentence for the
 * polite live region: the AI seats' bids and cards, the trump, who took each
 * trick, and the player's turn. The player's own moves are not repeated.
 */
function describeTarneeb(prev: TarneebRound | null, next: TarneebRound): string {
  const parts: string[] = [];
  // A new round starts with a new, empty auction.
  const fresh =
    !prev ||
    (next.auction.actions.length === 0 && next.auction !== prev.auction) ||
    next.history.length < prev.history.length;
  const base = fresh ? null : prev;
  if (fresh) parts.push('توزيع جديد');

  for (const action of next.auction.actions.slice(base?.auction.actions.length ?? 0)) {
    if (action.seat === HUMAN) continue;
    parts.push('pass' in action ? `${SEAT_NAMES[action.seat]} باس` : `${SEAT_NAMES[action.seat]} طلب ${action.value}`);
  }
  if (next.trump && next.trump !== base?.trump) parts.push(`الطرنيب ${SUIT_NAME_AR[next.trump]}`);
  for (const play of allPlays(next).slice(base ? allPlays(base).length : 0)) {
    if (play.seat !== HUMAN) parts.push(`${SEAT_NAMES[play.seat]}: ${cardName(play.card)}`);
  }
  for (const trick of next.history.slice(base?.history.length ?? 0)) parts.push(TOOK_TRICK[trick.winner]);
  if (next.phase === 'complete' && base?.phase !== 'complete') parts.push('انتهى الدست');

  const yourTurn = next.turn === HUMAN && (base?.turn !== HUMAN || base?.phase !== next.phase);
  if (yourTurn) {
    if (next.phase === 'bidding') parts.push('دورك للمزايدة');
    else if (next.phase === 'trump') parts.push('اختر الطرنيب');
    else if (next.phase === 'playing') parts.push('دورك');
  }
  return parts.join('، ');
}

const createFreshMatch = () =>
  createMatch({ players: TARNEEB_PLAYERS, units: TARNEEB_TEAMS, target: DEFAULT_TARNEEB.target });

const EMPTY_STATS: MatchStats = { played: 0, wins: 0, losses: 0, draws: 0 };

export default function Tarneeb() {
  const [match, setMatch] = useState<MatchState | null>(null);
  const [round, setRound] = useState<TarneebRound | null>(null);
  const [stats, setStats] = useState<MatchStats>(EMPTY_STATS);
  /** A completed trick stays on the table until the player says continue. */
  const [paused, setPaused] = useState(false);
  const { sweeping, sweep, stop: stopSweep } = useSweep(() => setPaused(false));
  /** Draw every card as one big rank instead of pips. */
  const [large, setLarge] = useState(false);
  /** The card picked on a touch screen, waiting for a second tap to play it. */
  const [selected, setSelected] = useState<string | null>(null);

  /** The live region's text, and the round it was worked out against. */
  const [announcement, setAnnouncement] = useState('');
  const announced = useRef<TarneebRound | null>(null);
  const recorded = useRef<MatchState | null>(null);
  const seenHistory = useRef(0);

  useEffect(() => {
    const fresh = createFreshMatch();
    setMatch(fresh);
    setRound(createRound(DEFAULT_TARNEEB, fresh.dealer));
    setStats(readStats('tarneeb'));
    setLarge(readLargeCards());
  }, []);

  // One effect drives the whole table: it holds a just-completed trick for the
  // player, and otherwise lets the next AI seat act after a beat.
  useEffect(() => {
    if (!round) return;
    if (round.phase === 'playing' && round.history.length > seenHistory.current) {
      seenHistory.current = round.history.length;
      setPaused(true);
      return;
    }
    seenHistory.current = round.history.length;
    if (paused || round.phase === 'complete') return;
    const seat = round.turn;
    if (seat === null || seat === HUMAN) return;
    const timer = window.setTimeout(() => {
      setRound((current) => {
        if (!current || current !== round) return current;
        if (current.phase === 'bidding') {
          const value = chooseBid(current, seat);
          return value === null ? pass(current, seat) : bid(current, seat, value);
        }
        if (current.phase === 'trump') return engineChooseTrump(current, seat, chooseTrump(current, seat));
        if (current.phase === 'playing') return playCard(current, seat, choosePlay(current, seat));
        return current;
      });
    }, AI_DELAY);
    return () => window.clearTimeout(timer);
  }, [round, paused]);

  useEffect(() => {
    setSelected(null);
  }, [round]);

  useEffect(() => {
    if (!round) return;
    const text = describeTarneeb(announced.current, round);
    announced.current = round;
    if (text) setAnnouncement(text);
  }, [round]);

  useEffect(() => {
    if (!match || !isMatchOver(match) || recorded.current === match) return;
    recorded.current = match;
    setStats(recordMatch('tarneeb', match.winner === teamOf(HUMAN) ? 'win' : 'loss'));
  }, [match]);

  const hand = useMemo(() => {
    if (!round) return [];
    return round.hands[HUMAN].toSorted(
      (a, b) => SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || power(b) - power(a),
    );
  }, [round]);

  const said = round?.auction.actions.at(-1);
  useSoundOn(round?.auction.actions.length, said && 'pass' in said ? 'pass' : 'bid');
  useSoundOn(round?.trump, 'named');
  useSoundOn(match && isMatchOver(match) && match.winner !== teamOf(HUMAN), 'loss');

  // Hooks run before the loading return below; the drop handler reaches the
  // current render's `play` through a ref.
  const playRef = useRef<(card: Card) => void>(() => {});
  const { drag, ghostRef, startDrag, isTouchPick } = useCardDrag<Card>({
    onDrop: (element, card) => {
      if (element?.closest('.sz-tbl')) playRef.current(card);
    },
  });
  const { depart, departure } = useCardFlight();
  // Every move unmounts the focused control (a played card, the bid buttons);
  // this puts focus back on the table instead of <body>.
  const tableRef = useFocusRescue<HTMLDivElement>(['.sz-tbl__actions', '.sz-tbl__hand']);

  if (!match || !round) {
    return <div className="py-16 text-center text-sm text-muted-foreground">جاري التوزيع…</div>;
  }

  const humanTurn = round.turn === HUMAN;
  const canPlay = round.phase === 'playing' && humanTurn && !paused;
  const legal = canPlay ? legalPlays(round, HUMAN) : [];
  const legalIds = new Set(legal.map((card) => card.id));

  const play = (card: Card) => {
    if (!legalIds.has(card.id)) return;
    setSelected(null);
    depart(card.id, ghostRef.current ?? document.querySelector(`.sz-tbl__hand [data-card="${card.id}"]`));
    setRound((current) => (current ? playCard(current, HUMAN, card) : current));
  };
  playRef.current = play;
  // On a touch screen a tap only picks the card — raised and ringed — and a
  // second tap on it plays. A mouse click plays at once, and a drag plays out.
  const tapCard = (card: Card) => {
    if (!legalIds.has(card.id)) return;
    if (isTouchPick(selected === card.id)) {
      setSelected(card.id);
      return;
    }
    play(card);
  };
  const placeBid = (value: number) => setRound((current) => (current ? bid(current, HUMAN, value) : current));
  const doPass = () => setRound((current) => (current ? pass(current, HUMAN) : current));
  const nameTrump = (suit: Suit) =>
    setRound((current) => (current ? engineChooseTrump(current, HUMAN, suit) : current));

  const nextRound = () => {
    if (round.phase !== 'complete') return;
    const advanced = applyRound(match, isRedeal(round) ? [0, 0] : scoreRound(round));
    setMatch(advanced);
    seenHistory.current = 0;
    stopSweep();
    setPaused(false);
    if (!isMatchOver(advanced)) setRound(createRound(DEFAULT_TARNEEB, advanced.dealer));
  };
  const newGame = () => {
    const fresh = createFreshMatch();
    recorded.current = null;
    seenHistory.current = 0;
    stopSweep();
    setPaused(false);
    setMatch(fresh);
    setRound(createRound(DEFAULT_TARNEEB, fresh.dealer));
  };

  const toggleLarge = () =>
    setLarge((value) => {
      writeLargeCards(!value);
      return !value;
    });

  const trick = paused && round.history.length > 0 ? round.history[round.history.length - 1].plays : round.trick;
  const trickWinnerSeat = paused && round.history.length > 0 ? round.history[round.history.length - 1].winner : null;
  const cardAt = (seat: number) => trick.find((play) => play.seat === seat)?.card;

  const you = teamOf(HUMAN);
  const them = you === 0 ? 1 : 0;
  const declTeam = round.declarer !== null ? teamOf(round.declarer) : null;
  const declTricks = declTeam !== null ? round.tricks[declTeam] : 0;
  const made = declTeam !== null && declTricks >= (round.auction.highBid ?? 0);
  const swept = declTricks >= TARNEEB_HAND;
  // Second person when the declarer is you: "أنت طلبت 8 وأكلت 9".
  const bidVerb = round.declarer === HUMAN ? 'طلبت' : 'طلب';
  const tookVerb = round.declarer === HUMAN ? 'وأكلت' : 'وأكل';
  const roundPoints = round.phase === 'complete' && !isRedeal(round) ? scoreRound(round) : null;
  const bidding = round.phase === 'bidding' || round.phase === 'trump';
  /** What a seat last said in the auction; afterwards, only what the bidder has to make. */
  const seatNote = (seat: number): React.ReactNode => {
    if (!bidding) return round.declarer === seat ? round.auction.highBid : undefined;
    const last = round.auction.actions.findLast((action) => action.seat === seat);
    if (!last) return undefined;
    return 'pass' in last ? 'باس' : last.value;
  };
  const choosing = !paused && round.phase !== 'playing';
  /** The round went to the player's side: the bid held, or the others' fell. */
  const won = round.phase === 'complete' && !paused && roundPoints !== null && roundPoints[you] > 0;

  return (
    <div ref={tableRef} className="flex h-full select-none flex-col">
      {/* One persistent polite region for everything the other seats do. */}
      <div role="status" className="sr-only">{announcement}</div>
      <TableMenu
        scores={[
          { label: 'لنا', value: match.scores[you], ours: true },
          { label: 'لهم', value: match.scores[them] },
          { label: 'الهدف', value: match.options.target },
          { label: 'الدست', value: match.round + 1 },
        ]}
        stats={stats}
        large={large}
        onLarge={toggleLarge}
        onNew={newGame}
      />

      <TrickBar
        ours={{ label: 'لنا', score: match.scores[you], tricks: round.tricks[you] }}
        theirs={{ label: 'لهم', score: match.scores[them], tricks: round.tricks[them] }}
        contract={
          round.declarer !== null && round.auction.highBid !== null
            ? { value: round.auction.highBid, ours: declTeam === you, suit: round.trump, from: SEAT_FROM[round.declarer] }
            : null
        }
      />

      <div className="sz-tbl" dir="ltr">
        <div className="sz-tbl__stage">
          {round.trump && (
            <div key={round.trump} className="sz-tbl__emblem">
              <SuitMark suit={round.trump} />
              <span className="sr-only">الطرنيب {SUIT_NAME_AR[round.trump]}</span>
            </div>
          )}

          {[2, 1, 3].map((seat) => (
            <TableSeat
              key={seat}
              position={SEAT_POSITIONS[seat]}
              name={SEAT_NAMES[seat]}
              count={round.hands[seat].length}
              note={seatNote(seat)}
              noteKey={round.auction.actions.filter((action) => action.seat === seat).length}
              turn={round.turn === seat && !paused}
            />
          ))}

          <div className="sz-tbl__centre">
            <TableTrick
              places={[2, 1, 3, HUMAN].map((seat) => ({ position: SEAT_POSITIONS[seat], seatName: SEAT_NAMES[seat], card: cardAt(seat) }))}
              winner={trickWinnerSeat === null ? null : SEAT_POSITIONS[trickWinnerSeat]}
              sweeping={sweeping}
              large={large}
              departure={departure}
            />
          </div>

          <div
            className={cn('sz-tbl__actions', choosing && 'sz-tbl__actions--centre')}
            data-focus-group="actions"
            dir="rtl"
          >
            {paused ? (
              !sweeping && (
                <button type="button" onClick={sweep} className="sz-tbl__go sz-tbl__go--table">
                  كمّل
                </button>
              )
            ) : round.phase === 'bidding' ? (
              <Bidding
                high={round.auction.highBid}
                options={humanTurn ? legalBids(round) : null}
                waiting={`${round.auction.highBid === null ? 'يفتح' : 'دور'} ${SEAT_NAMES[round.turn ?? 0]}…`}
                onBid={placeBid}
                onPass={doPass}
              />
            ) : round.phase === 'trump' ? (
              round.declarer === HUMAN ? (
                <TrumpPicker onPick={nameTrump} />
              ) : (
                <p>{SEAT_NAMES[round.declarer ?? 0]} يختار الطرنيب…</p>
              )
            ) : round.phase === 'playing' ? (
              <p>{humanTurn ? 'دورك — نزّل ورقة' : `دور ${SEAT_NAMES[round.turn ?? 0]}…`}</p>
            ) : (
              <div className="sz-tbl__result">
                <p className="sz-tbl__result-title">
                  {isRedeal(round) ? 'الكل باس' : made ? 'نجح الطلب' : 'فشل الطلب'}
                </p>
                <p>
                  {isRedeal(round) ? (
                    'إعادة التوزيع'
                  ) : (
                    <>
                      {SEAT_NAMES[round.declarer ?? 0]} {bidVerb} {round.auction.highBid} {tookVerb} {declTricks}
                      {swept && ' · كبوت!'}
                      {roundPoints && (
                        <>
                          <br />
                          لنا <bdi>{roundPoints[you]}</bdi> ولهم <bdi>{roundPoints[them]}</bdi>
                        </>
                      )}
                    </>
                  )}
                </p>
                {isMatchOver(match) ? (
                  <>
                    <p className="text-xl text-primary">{match.winner === you ? 'فزتم بالمباراة!' : 'خسرتم المباراة'}</p>
                    <button type="button" onClick={newGame} className="sz-tbl__go">
                      لعبة جديدة
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={nextRound} className="sz-tbl__go">
                    الدست الجاي
                  </button>
                )}
              </div>
            )}
          </div>

          {won && <WinBurst marks={SUITS.map((suit) => <SuitMark key={suit} suit={suit} />)} />}

          <TableHand
            cards={hand}
            large={large}
            legalIds={legalIds}
            selected={selected}
            onPress={startDrag}
            onTap={tapCard}
          />
        </div>
      </div>

      {drag && <CardGhost drag={drag} ghostRef={ghostRef} large={large} />}
    </div>
  );
}

export function TarneebRules() {
  return (
    <>
      <ul className="list-disc space-y-1 ps-5">
        <li>أربعة لاعبين في فريقين، وشريكك قبالك. يمشي الدور إلى اليمين.</li>
        <li>تُوزَّع الأوراق كلها، 13 ورقة لكل لاعب.</li>
        <li>
          الطلب من 7 إلى 13، وكل طلب أعلى من الذي قبله. إن لم ترغب بالطلب فقل «باس»، ومن يفز
          بالطلب يختار الطرنيب.
        </li>
        <li>يبدأ الطالب باللعب، ويجب أن تتبع اللون إن كان معك؛ وإن لم يكن معك فيجوز أن تلعب أي ورقة.</li>
        <li>الطرنيب يأكل أي ورقة، وإن لم يُلعَب طرنيب تأكل أعلى ورقة من اللون المطلوب.</li>
        <li>إن أكل فريق الطالب عدد الأكلات الذي طلبه سجّل عدد ما أكل، وإن قصّر سجّل الخصوم قيمة الطلب.</li>
        <li>
          الكبوت: من يطلب 13 ويأخذها كلها سجّل 26، وإن فشل خسر 16 وسجّل الخصوم ضعف أكلاتهم. ومن يأخذ
          الأكلات الثلاث عشرة على طلب أقل يُكافأ بثلاث نقاط زيادة.
        </li>
        <li>أول فريق يبلغ 41 نقطة يفوز بالمباراة.</li>
        <li>
          أونلاين: افتح طاولة وادعُ أصحابك برابطها، والمقاعد الفارغة يلعبها الحاسوب. لكل حركة 30 ثانية، ومن ينفد وقته يلعب
          عنه الحاسوب حتى يعود. تُحتسب الطاولة في التصنيف حين يجلس لاعبان على الأقل في فريقين مختلفين.
        </li>
      </ul>
    </>
  );
}
