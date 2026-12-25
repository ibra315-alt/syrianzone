import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { cardName, type Card, type Suit } from '@/Domain/games/cards';
import SuitMark, { CourtMark } from '@/Domain/games/SuitMark';
import { power } from '../_lib/cardGames/hand';
import { readLargeCards, writeLargeCards } from '../_lib/cardDisplay';
import { readStats, recordMatch, type MatchStats } from '../_lib/scores';
import {
  CONTRACTS,
  CONTRACT_INFO,
  DEFAULT_TRIX,
  TRIX_PLAYERS,
  TRIX_POSITION,
  beginDeal,
  chooseContract,
  createGame,
  finishDeal,
  kingOf,
  legalPlays,
  pass,
  playCard,
  scoreDeal,
  standings,
  type Contract,
  type TrixDeal,
  type TrixGame,
  type TrixOptions,
} from '../_lib/trix';
import { chooseContractFor, choosePlay } from '../_lib/trixAi';
import ContractBar from './table/ContractBar';
import ContractMark from './table/ContractMark';
import ContractPicker from './table/ContractPicker';
import DealScores from './table/DealScores';
import Lanes from './table/Lanes';
import { CardGhost, SEAT_POSITIONS, TableHand, TableSeat } from './table/TableParts';
import TableMenu from './table/TableMenu';
import TableTrick from './table/TableTrick';
import WinBurst from './table/WinBurst';
import { useCardFlight } from '../_lib/cardFlight';
import { points as pointsText, signedPoints } from '../_lib/points';
import { useCardDrag } from '../_lib/useCardDrag';
import { useFocusRescue } from '../_lib/useFocusRescue';
import { useSoundOn } from '../_lib/useSoundOn';
import { useSweep } from '../_lib/useSweep';
import { cn } from '@/Lib/utils';
import './table.css';
import './table/trix.css';

/** Seat 0 is the player; 1 right, 2 opposite, 3 left: a turn passes to the right. */
const HUMAN = 0;
const SEAT_NAMES = ['أنت', 'يمينك', 'شريكك', 'يسارك'];
/** In يهودية there is no partner, so the opposite seat is just "across from you". */
const SOLO_SEAT_NAMES = ['أنت', 'يمينك', 'قبالك', 'يسارك'];
/** Seat labels for a game: فريقين share partners, يهودية has everyone alone. */
const seatNames = (teams: boolean) => (teams ? SEAT_NAMES : SOLO_SEAT_NAMES);
/** Black and red take turns, so two suits never run into each other in the hand. */
const SUITS: Suit[] = ['S', 'H', 'C', 'D'];
const AI_DELAY = 700;

const turnOf = (deal: TrixDeal) => (deal.contract === 'trix' ? deal.turn : deal.round.turn);

/**
 * What changed at the table since the last state, as one sentence for the
 * polite live region: the contract, the other seats' cards and passes, who took
 * each trick, who went out, and the player's turn. The player's own moves are
 * not repeated.
 */
function describeTrix(prev: TrixGame | null, next: TrixGame): string {
  const names = seatNames(next.options.teams);
  const parts: string[] = [];

  if (next.complete) return prev?.complete ? '' : 'انتهت اللعبة';
  if (next.hands && kingOf(next) === HUMAN && !(prev?.hands && kingOf(prev) === HUMAN)) {
    return 'أنت الملك، اختر الطلب';
  }

  const deal = next.deal;
  if (!deal) return '';
  // The contracts of a kingdom are distinct, so kingdom + contract names a deal.
  const same = prev?.deal && prev.kingdom === next.kingdom && prev.deal.contract === deal.contract ? prev.deal : null;
  if (!same) parts.push(`الطلب ${CONTRACT_INFO[deal.contract].name}، الملك ${names[kingOf(next)]}`);

  if (deal.contract === 'trix') {
    const before = same?.contract === 'trix' ? same : null;
    if (before) {
      const mover = before.turn;
      if (mover !== HUMAN) {
        const laid = SUITS.flatMap((suit) =>
          (deal.layout.laid[suit] ?? []).slice((before.layout.laid[suit] ?? []).length).map((power) => ({ suit, power })),
        );
        if (laid.length > 0) {
          for (const { suit, power } of laid) {
            parts.push(`${names[mover]}: ${cardName({ suit, rank: power === 14 ? 1 : power })}`);
          }
        } else if (deal.turn !== before.turn) {
          parts.push(`${names[mover]} باس`);
        }
      }
      for (const seat of deal.out.slice(before.out.length)) {
        parts.push(seat === HUMAN ? 'أنهيتَ أوراقك' : `${names[seat]} أنهى أوراقه`);
      }
    }
  } else {
    const before = same && same.contract !== 'trix' ? same.round : null;
    const plays = (round: typeof deal.round) => [...round.history.flatMap((t) => t.plays), ...round.trick];
    for (const play of plays(deal.round).slice(before ? plays(before).length : 0)) {
      if (play.seat !== HUMAN) parts.push(`${names[play.seat]}: ${cardName(play.card)}`);
    }
    for (const trick of deal.round.history.slice(before?.history.length ?? 0)) {
      parts.push(trick.winner === HUMAN ? 'أخذتَ الأكلة' : `أخذ ${names[trick.winner]} الأكلة`);
    }
  }

  if (deal.phase === 'complete' && same?.phase !== 'complete') parts.push('انتهى الطلب');
  if (deal.phase === 'playing' && turnOf(deal) === HUMAN && (!same || turnOf(same) !== HUMAN)) parts.push('دورك');
  return parts.join('، ');
}

export default function Trix() {
  const [game, setGame] = useState<TrixGame | null>(null);
  const [large, setLarge] = useState(false);
  const [paused, setPaused] = useState(false);
  const { sweeping, sweep, stop: stopSweep } = useSweep(() => setPaused(false));
  /** The seat that has just passed in التركس, until somebody lays a card. */
  const [passed, setPassed] = useState<number | null>(null);
  const [stats, setStats] = useState<MatchStats>({ played: 0, wins: 0, losses: 0, draws: 0 });
  /** The card picked on a touch screen, waiting for a second tap to play it. */
  const [selected, setSelected] = useState<string | null>(null);
  const seen = useRef(0);
  const recorded = useRef(false);
  /** The live region's text, and the game state it was worked out against. */
  const [announcement, setAnnouncement] = useState('');
  const announced = useRef<TrixGame | null>(null);

  const fresh = (opts: TrixOptions) => {
    seen.current = 0;
    recorded.current = false;
    stopSweep();
    setPaused(false);
    setPassed(null);
    setGame(beginDeal(createGame(opts)));
  };

  useEffect(() => {
    setLarge(readLargeCards());
    setStats(readStats('trix'));
    fresh(DEFAULT_TRIX);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Record the session once it ends: the player's unit is always index 0.
  useEffect(() => {
    if (!game?.complete || recorded.current) return;
    recorded.current = true;
    setStats(recordMatch('trix', standings(game).winner === 0 ? 'win' : 'loss'));
  }, [game]);

  // One effect drives the table: holds a completed trick, and otherwise lets the
  // next AI seat act after a beat.
  useEffect(() => {
    if (!game || game.complete) return;

    const deal = game.deal;
    if (deal && deal.contract !== 'trix') {
      const done = deal.round.history.length;
      if (deal.phase === 'playing' && done > seen.current) {
        seen.current = done;
        setPaused(true);
        return;
      }
      seen.current = done;
    }
    if (paused) return;

    // The kingdom holder names the next contract.
    if (game.hands) {
      if (kingOf(game) === HUMAN) return;
      const timer = window.setTimeout(() => {
        setGame((g) => (g && g.hands ? chooseContract(g, chooseContractFor(g.hands, kingOf(g), g.remaining)) : g));
      }, AI_DELAY);
      return () => window.clearTimeout(timer);
    }

    const d = game.deal;
    if (!d || d.phase !== 'playing') return;
    const seat = d.contract === 'trix' ? d.turn : d.round.turn;
    if (seat === HUMAN) return;
    const timer = window.setTimeout(() => {
      const card = choosePlay(d, seat, game.options);
      setPassed(card ? null : seat);
      setGame((g) => (g === game ? { ...g, deal: card ? playCard(d, seat, card) : pass(d, seat) } : g));
    }, AI_DELAY);
    return () => window.clearTimeout(timer);
  }, [game, paused]);

  // The king sees the hand before naming the contract.
  const hand = useMemo(() => {
    if (!game) return [];
    const { deal } = game;
    const cards = !deal ? (game.hands?.[HUMAN] ?? []) : deal.contract === 'trix' ? deal.hands[HUMAN] : deal.round.hands[HUMAN];
    return cards.toSorted((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || power(a) - power(b));
  }, [game]);

  useEffect(() => {
    setSelected(null);
  }, [game?.deal]);

  useEffect(() => {
    if (!game) return;
    const text = describeTrix(announced.current, game);
    announced.current = game;
    if (text) setAnnouncement(text);
  }, [game]);

  useSoundOn(game?.deal && `${game.kingdom}${game.deal.contract}`, 'named');
  useSoundOn(passed === null ? null : String(passed), 'pass');
  useSoundOn(game?.complete && standings(game).winner !== 0, 'loss');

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

  if (!game) {
    return <div className="py-16 text-center text-sm text-muted-foreground">جاري التوزيع…</div>;
  }

  const deal = game.deal;
  const turnSeat = deal ? (deal.contract === 'trix' ? deal.turn : deal.round.turn) : null;
  const humanTurn = deal?.phase === 'playing' && turnSeat === HUMAN && !paused;
  const legal = humanTurn && deal ? legalPlays(deal, HUMAN) : [];
  const legalIds = new Set(legal.map((card) => card.id));
  const canPass = humanTurn && deal?.contract === 'trix' && legal.length === 0;

  // The trick to draw. While paused the one that just finished stays on the
  // table, so its cards are still there when the player taps "كمّل" — as in
  // tarneeb — rather than vanishing before the pause.
  const liveTrick = deal && deal.contract !== 'trix' ? deal.round.trick : [];
  const lastTrick =
    deal && deal.contract !== 'trix' && paused && deal.round.history.length > 0
      ? deal.round.history[deal.round.history.length - 1]
      : null;
  const trickPlays = lastTrick ? lastTrick.plays : liveTrick;
  const trickWinnerSeat = lastTrick ? lastTrick.winner : null;

  const play = (card: Card) => {
    if (!legalIds.has(card.id)) return;
    setSelected(null);
    setPassed(null);
    depart(card.id, ghostRef.current ?? document.querySelector(`.sz-tbl__hand [data-card="${card.id}"]`));
    setGame((g) => (g?.deal ? { ...g, deal: playCard(g.deal, HUMAN, card) } : g));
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
  const doPass = () => {
    setPassed(HUMAN);
    setGame((g) => (g?.deal ? { ...g, deal: pass(g.deal, HUMAN) } : g));
  };

  const nameContract = (contract: Contract) =>
    setGame((g) => (g && g.hands ? chooseContract(g, contract) : g));

  const nextDeal = () => {
    stopSweep();
    setPaused(false);
    setPassed(null);
    seen.current = 0;
    setGame((g) => {
      if (!g?.deal || g.deal.phase !== 'complete') return g;
      const finished = finishDeal(g);
      return finished.complete ? finished : beginDeal(finished);
    });
  };

  const toggleLarge = () =>
    setLarge((value) => {
      writeLargeCards(!value);
      return !value;
    });
  const setMode = (teams: boolean) => {
    if (teams === game.options.teams) return;
    fresh({ teams });
  };

  const { totals, winner } = standings(game);
  const names = seatNames(game.options.teams);
  const teams = game.options.teams;
  const units = teams ? ['فريقك', 'الخصوم'] : names;
  const king = kingOf(game);
  const isKing = game.hands !== null && king === HUMAN;
  const dealOver = deal?.phase === 'complete' && !paused;
  /** What the deal on the table brings each seat; an avoidance contract already costs while it runs. */
  const brought = deal && (deal.contract !== 'trix' || dealOver) ? scoreDeal(deal) : null;
  /** The same per side: partners together, or every seat alone. */
  const sides = totals.map((total, i) => {
    const now = brought && (teams ? brought[i] + brought[i + 2] : brought[i]);
    return { name: units[i], brought: now, total: total + (now ?? 0) };
  });
  const won = game.complete ? winner === 0 : dealOver && deal.contract === 'trix' && deal.out[0] === HUMAN;
  const lanes = deal?.contract === 'trix' ? deal : null;

  /** What stands by a seat's name: its place, a pass or the cards left in التركس; otherwise what the deal cost it. */
  const seatNote = (seat: number): React.ReactNode => {
    if (dealOver) return undefined;
    if (lanes) {
      const place = lanes.out.indexOf(seat);
      if (place >= 0) return <bdi dir="ltr">{signedPoints(TRIX_POSITION[place])}</bdi>;
      return passed === seat ? 'باس' : lanes.hands[seat].length;
    }
    return brought && brought[seat] !== 0 ? <bdi dir="ltr">{signedPoints(brought[seat])}</bdi> : undefined;
  };
  const noteKey = (seat: number): string => `${passed === seat}${lanes?.out.includes(seat)}${brought?.[seat]}`;

  return (
    <div ref={tableRef} className="flex h-full select-none flex-col">
      {/* One persistent polite region for everything the other seats do. */}
      <div role="status" className="sr-only">{announcement}</div>
      <TableMenu
        scores={[
          ...totals.map((total, i) => ({ label: units[i], value: pointsText(total), ours: i === 0 })),
          { label: 'المملكة', value: Math.min(game.kingdom + 1, TRIX_PLAYERS) },
        ]}
        stats={stats}
        large={large}
        onLarge={toggleLarge}
        onNew={() => fresh(game.options)}
      >
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="طريقة اللعب">
          {[false, true].map((mode) => (
            <Button
              key={String(mode)}
              variant={mode === teams ? 'default' : 'outline'}
              aria-pressed={mode === teams}
              onClick={() => setMode(mode)}
              className="h-12 rounded-full text-base font-bold"
            >
              {mode ? 'فريقين' : 'يهودية'}
            </Button>
          ))}
        </div>
      </TableMenu>

      <ContractBar
        start={{ label: teams ? 'لنا' : 'أنت', value: pointsText(sides[0].total), king: king === HUMAN && !game.complete }}
        end={
          teams
            ? { label: 'لهم', value: pointsText(sides[1].total) }
            : { label: 'المملكة', value: `${Math.min(game.kingdom + 1, TRIX_PLAYERS)}/${TRIX_PLAYERS}` }
        }
        remaining={game.remaining}
        current={deal?.contract ?? null}
        summary={deal ? `الطلب ${CONTRACT_INFO[deal.contract].name}، الملك ${names[king]}` : ''}
      />

      <div className="sz-tbl" dir="ltr">
        <div className={cn('sz-tbl__stage', (lanes || isKing) && 'sz-tbl__stage--open')}>
          {deal && !lanes && !dealOver && (
            <div key={deal.contract} className="sz-tbl__emblem">
              <ContractMark contract={deal.contract} />
            </div>
          )}

          {[2, 1, 3].map((seat) => (
            <TableSeat
              key={seat}
              position={SEAT_POSITIONS[seat]}
              name={
                <>
                  {names[seat]}
                  {king === seat && !game.complete && (
                    <>
                      <CourtMark rank={13} className="ms-1 inline size-3.5 align-[-0.15em]" />
                      <span className="sr-only">، الملك</span>
                    </>
                  )}
                </>
              }
              count={handCount(game, seat)}
              note={seatNote(seat)}
              noteKey={noteKey(seat)}
              turn={deal?.phase === 'playing' ? turnSeat === seat && !paused : game.hands !== null && king === seat}
            />
          ))}

          <div className="sz-tbl__centre">
            {lanes && !dealOver ? (
              <Lanes
                laid={lanes.layout.laid}
                mine={legalIds}
                onLay={(id) => legal.filter((card) => card.id === id).forEach(play)}
              />
            ) : (
              <TableTrick
                places={[2, 1, 3, HUMAN].map((seat) => ({
                  position: SEAT_POSITIONS[seat],
                  seatName: names[seat],
                  card: trickPlays.find((played) => played.seat === seat)?.card,
                }))}
                winner={trickWinnerSeat === null ? null : SEAT_POSITIONS[trickWinnerSeat]}
                sweeping={sweeping}
                large={large}
                departure={departure}
              />
            )}
          </div>

          <div
            className={cn('sz-tbl__actions', (game.complete || isKing || dealOver || !deal) && 'sz-tbl__actions--centre')}
            data-focus-group="actions"
            dir="rtl"
          >
            {game.complete ? (
              <div className="sz-tbl__result">
                <p className="sz-tbl__result-title">
                  {winner === null ? 'تعادل' : winner === 0 ? (teams ? 'فزتم!' : 'فزت!') : `الفائز ${units[winner]}`}
                </p>
                <DealScores rows={sides.map((side) => ({ ...side, brought: null }))} />
                <button type="button" onClick={() => fresh(game.options)} className="sz-tbl__go">
                  لعبة جديدة
                </button>
              </div>
            ) : isKing ? (
              <>
                <p className="text-lg">أنت الملك، اختر الطلب</p>
                <ContractPicker available={game.remaining} onPick={nameContract} />
              </>
            ) : paused ? (
              !sweeping && (
                <button type="button" onClick={sweep} className="sz-tbl__go sz-tbl__go--table">
                  كمّل
                </button>
              )
            ) : deal && dealOver ? (
              <div className="sz-tbl__result">
                <p className="sz-tbl__result-title">{CONTRACT_INFO[deal.contract].name}</p>
                <DealScores rows={sides} />
                <button type="button" onClick={nextDeal} className="sz-tbl__go">
                  الطلب الجاي
                </button>
              </div>
            ) : deal ? (
              canPass ? (
                <button type="button" onClick={doPass} className="sz-tbl__go">
                  باس
                </button>
              ) : (
                <p>{humanTurn ? 'دورك — نزّل ورقة' : `دور ${names[turnSeat ?? 0]}…`}</p>
              )
            ) : (
              <p className="text-lg">الملك {names[king]} يختار الطلب…</p>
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

export function TrixRules() {
  return (
    <>
      <p>تركس لعبة أربعة لاعبين بلا طرنيب، تُلعب عشرين مصفًا: أربع ممالك، لكل لاعب مملكة يختار فيها الطلبات الخمسة.</p>
      <ul className="list-disc space-y-1 ps-5">
        {CONTRACTS.map((contract) => (
          <li key={contract}>{CONTRACT_INFO[contract].name}</li>
        ))}
      </ul>
      <ul className="list-disc space-y-1 ps-5">
        <li>البنات: كل بنت −25. الديناري: كل دينارية −10. اللطوش: كل لطش −15. شيخ الكبة: من يأخذه −75.</li>
        <li>التركس: ابدأ من الشاب، ومن أنهى أوراقه أولًا +200 ثم +150 ثم +100 ثم +50.</li>
        <li>يمشي الدور إلى اليمين، ويجب اتباع اللون. وفي شيخ الكبة لا تبدأ بالكبة إلا إن كانت كل أوراقك كبة.</li>
        <li>يهودية: كل لاعب لنفسه. فريقين: المتقابلان شريكان وتُجمع نقاطهما.</li>
        <li>
          أونلاين: افتح طاولة وادعُ أصحابك برابطها، والمقاعد الفارغة يلعبها الحاسوب. لكل حركة 30 ثانية، ومن ينفد وقته يلعب
          عنه الحاسوب حتى يعود. تُحتسب الطاولة في التصنيف حين يجلس لاعبان على الأقل في طرفين متنافسين.
        </li>
      </ul>
    </>
  );
}

function handCount(game: TrixGame, seat: number): number {
  const deal = game.deal;
  if (!deal) return game.hands ? game.hands[seat].length : 0;
  return deal.contract === 'trix' ? deal.hands[seat].length : deal.round.hands[seat].length;
}
