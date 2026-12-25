import React, { useEffect, useMemo, useState } from 'react';
import { Bot, Eye } from 'lucide-react';
import { cardTablePath } from '@/Domain/cards/api';
import type { CardAction, CardTable, TarneebView, TrixView } from '@/Domain/cards/types';
import { SUIT_NAME_AR, type Card, type Suit } from '@/Domain/games/cards';
import SuitMark, { CourtMark } from '@/Domain/games/SuitMark';
import { googleLoginHref } from '@/Lib/authRedirect';
import { cn } from '@/Lib/utils';
import { readLargeCards } from '../../_lib/cardDisplay';
import { useCardFlight } from '../../_lib/cardFlight';
import { CONTRACT_NAME, cardOf, seatAt, seatName, sortHand, statusText, unitName, unitOf, unitsOf } from '../../_lib/cardOnline';
import { points as pointsText, signedPoints } from '../../_lib/points';
import { teamOf } from '../../_lib/tarneeb';
import { TRIX_PLAYERS, TRIX_POSITION } from '../../_lib/trix';
import { useCardDrag } from '../../_lib/useCardDrag';
import { useFocusRescue } from '../../_lib/useFocusRescue';
import { useShownTrick } from '../../_lib/useShownTrick';
import { useSoundOn } from '../../_lib/useSoundOn';
import ContractBar from '../table/ContractBar';
import ContractMark from '../table/ContractMark';
import Lanes from '../table/Lanes';
import Face, { type Mood } from '../table/Face';
import { CardGhost, SEAT_POSITIONS, TableHand, TableSeat } from '../table/TableParts';
import TableTrick from '../table/TableTrick';
import TrickBar from '../table/TrickBar';
import WinBurst from '../table/WinBurst';
import { AuctionPanel, DealResult, KingPanel, MatchResult, RoundResult, TurnClock, viewerWon } from './OnlineActions';
import '../table/trix.css';

const SUITS: Suit[] = ['S', 'H', 'C', 'D'];
/** A turn's length on the server (`CardTables::TURN_MS`), for the line that runs out under a name. */
const TURN_MS = 30_000;

interface OnlineCardTableProps {
  table: CardTable;
  busy: boolean;
  timeLeft: number | null;
  syncError: boolean;
  signedIn: boolean;
  send: (action: CardAction) => void;
  /** Take the seat back from the computer. */
  reclaim: () => void;
}

/** A running or finished طرنيب or تركس table online, as its viewer may see it. The server is the referee. */
export default function OnlineCardTable({ table, busy, timeLeft, syncError, signedIn, send, reclaim }: OnlineCardTableProps): React.ReactElement {
  const { game, my_seat: me, legal } = table;
  const tarneeb = game === 'tarneeb' ? (table.state as TarneebView | null) : null;
  const trix = game === 'trix' ? (table.state as TrixView | null) : null;
  const deal = trix?.deal ?? null;
  const round = tarneeb?.round ?? null;
  const active = table.status === 'active';

  const [large, setLarge] = useState(false);
  /** The card picked on a touch screen, or on its way to the server. */
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => setLarge(readLargeCards()), []);
  useEffect(() => setSelected(null), [table.step]);

  const hand = useMemo(() => sortHand(game, table.hand ?? []), [game, table.hand]);
  const trick = useShownTrick(round?.trick ?? deal?.trick ?? [], round?.last_trick ?? deal?.last_trick ?? null);
  const legalIds = new Set(busy ? [] : (legal?.cards ?? []));

  const said = round?.actions.at(-1);
  useSoundOn(round?.actions.length, said && 'pass' in said ? 'pass' : 'bid');
  useSoundOn(round?.trump ?? (deal && `${trix?.kingdom}${deal.contract}`), 'named');
  useSoundOn(active && me !== null && table.turn === me, 'turn');
  useSoundOn(!!table.result && me !== null && !viewerWon(table), 'loss');

  const { depart, departure } = useCardFlight();
  const play = (card: Card) => {
    if (!legalIds.has(card.id)) return;
    setSelected(card.id);
    depart(card.id, ghostRef.current ?? document.querySelector(`.sz-tbl__hand [data-card="${card.id}"]`));
    send({ type: 'play', card: card.id });
  };
  const { drag, ghostRef, startDrag, isTouchPick } = useCardDrag<Card>({
    onDrop: (element, card) => {
      if (element?.closest('.sz-tbl')) play(card);
    },
  });
  const tapCard = (card: Card) => {
    if (!legalIds.has(card.id)) return;
    if (isTouchPick(selected === card.id)) setSelected(card.id);
    else play(card);
  };
  // A move unmounts the focused control; this puts focus back on the table.
  const tableRef = useFocusRescue<HTMLDivElement>(['.sz-tbl__actions', '.sz-tbl__hand']);

  const roundOver = active && trick.clear && (round?.phase === 'complete' || deal?.phase === 'complete');
  const lanes = active && deal?.contract === 'trix' && !roundOver ? deal : null;
  const auction = active && (round?.phase === 'bidding' || round?.phase === 'trump') ? round : null;
  const kingPicks = active && !!legal && legal.contracts.length > 0;
  const centred = !active || roundOver || auction !== null || !!trix?.choosing;

  /** What stands by a seat's name. */
  const seatNote = (seat: number): React.ReactNode => {
    if (table.seats[seat].away) return 'غائب';
    if (!active || roundOver) return undefined;
    if (auction) {
      const last = auction.actions.findLast((action) => action.seat === seat);
      return last && ('pass' in last ? 'باس' : last.value);
    }
    if (round) return seat === round.declarer ? round.high_bid : undefined;
    if (lanes) {
      const place = lanes.out.indexOf(seat);
      return place >= 0 ? <bdi dir="ltr">{signedPoints(TRIX_POSITION[place])}</bdi> : trix?.hand_sizes[seat];
    }
    const brought = deal?.points?.[seat];
    return brought ? <bdi dir="ltr">{signedPoints(brought)}</bdi> : undefined;
  };

  /** How a computer player takes what just happened, the same for everyone at the table. */
  const moodOf = (seat: number): Mood => {
    const earned = roundOver && deal?.points ? unitsOf(table).map((seats) => seats.reduce((sum, s) => sum + (deal.points?.[s] ?? 0), 0)) : null;
    if (table.result) return table.result.winner === unitOf(table, seat) ? 'happy' : 'sad';
    if (earned) return earned[unitOf(table, seat)] === Math.max(...earned) ? 'happy' : 'sad';
    if (roundOver && round?.high_bid && round.declarer !== null) {
      const made = round.tricks[teamOf(round.declarer)] >= round.high_bid;
      return made === (teamOf(seat) === teamOf(round.declarer)) ? 'happy' : 'sad';
    }
    if (trick.winner !== seat) return 'calm';
    if (deal) return deal.contract === 'tricks' ? 'sad' : 'calm';
    return 'happy';
  };

  const seatPlate = (position: number) => {
    const seat = seatAt(position, me);
    const entry = table.seats[seat];
    const turn = active && table.turn === seat;
    const note = seatNote(seat);
    return (
      <TableSeat
        key={position}
        position={SEAT_POSITIONS[position]}
        name={
          <>
            {entry.bot && <Bot className="sz-tbl__bot me-1 inline size-3.5 align-[-0.15em]" aria-hidden />}
            {seatName(table, seat)}
            {entry.bot && <span className="sr-only">، حاسوب</span>}
            {active && trix?.king === seat && (
              <>
                <CourtMark rank={13} className="ms-1 inline size-3.5 align-[-0.15em]" />
                <span className="sr-only">، الملك</span>
              </>
            )}
            {me !== null && position === 2 && table.teams && <span className="sr-only">، شريكك</span>}
          </>
        }
        avatar={entry.bot ? <Face seat={seat} mood={moodOf(seat)} /> : <span aria-hidden="true">{seatName(table, seat).charAt(0).toUpperCase()}</span>}
        ours={myUnit !== null && unitOf(table, seat) === myUnit}
        total={trix && active && !table.teams ? pointsText(trix.scores[seat] + (deal?.points?.[seat] ?? 0)) : undefined}
        count={(round?.hand_sizes ?? trix?.hand_sizes)?.[seat] ?? 0}
        note={note ?? undefined}
        noteKey={`${entry.away}${auction?.actions.length}${deal?.points?.[seat]}${lanes?.out.includes(seat)}`}
        turn={turn}
        fuse={turn && timeLeft !== null && !entry.bot && !entry.away ? timeLeft / TURN_MS : undefined}
      />
    );
  };

  const myUnit = me === null ? null : unitOf(table, me);
  const sideLabel = (unit: number): string =>
    myUnit === null ? (unit === 0 ? 'الفريق الأول' : 'الفريق الثاني') : unit === myUnit ? 'لنا' : 'لهم';
  /** Partnerships in the band's order: the viewer's first. */
  const sides = (myUnit === 1 ? [1, 0] : [0, 1]).map((unit) => ({ unit, label: sideLabel(unit) }));

  const units = trix
    ? unitsOf(table).map((seats, unit) => {
        const brought = deal?.points ? seats.reduce((sum, seat) => sum + (deal.points?.[seat] ?? 0), 0) : null;
        return {
          name: table.teams ? sideLabel(unit) : unit === myUnit ? 'أنت' : unitName(table, unit),
          brought,
          total: seats.reduce((sum, seat) => sum + trix.scores[seat], 0) + (brought ?? 0),
        };
      })
    : [];
  // Alone at the table there is no "them": the band shows the viewer, or whoever leads.
  const leader = units.toSorted((a, b) => b.total - a.total)[0];
  const first = myUnit === null && !table.teams ? leader : units[sides[0].unit === 1 && table.teams ? 1 : (myUnit ?? 0)];

  return (
    <div ref={tableRef} className="flex h-full select-none flex-col">
      {tarneeb && round && (
        <TrickBar
          ours={{ label: sides[0].label, score: tarneeb.match.scores[sides[0].unit], tricks: round.tricks[sides[0].unit] }}
          theirs={{ label: sides[1].label, score: tarneeb.match.scores[sides[1].unit], tricks: round.tricks[sides[1].unit] }}
          contract={
            round.declarer !== null && round.high_bid !== null
              ? {
                  value: round.high_bid,
                  ours: teamOf(round.declarer) === sides[0].unit,
                  suit: round.trump,
                  from: round.declarer === me ? 'منك' : `من ${seatName(table, round.declarer)}`,
                }
              : null
          }
        />
      )}
      {trix && first && (
        <ContractBar
          start={{ label: first.name, value: pointsText(first.total), king: active && trix.king === me }}
          end={
            table.teams
              ? { label: units[sides[1].unit].name, value: pointsText(units[sides[1].unit].total) }
              : { label: 'المملكة', value: `${Math.min(trix.kingdom + 1, TRIX_PLAYERS)}/${TRIX_PLAYERS}` }
          }
          remaining={trix.remaining}
          current={deal?.contract ?? null}
          summary={deal ? `الطلب ${CONTRACT_NAME[deal.contract]}، الملك ${seatName(table, trix.king)}` : ''}
        />
      )}

      <div className="sz-tbl" dir="ltr">
        <div className={cn('sz-tbl__stage', (lanes || kingPicks || roundOver || !active || (round?.phase === 'trump' && legal?.trump)) && 'sz-tbl__stage--open',
            hand.length === 0 && 'sz-tbl__stage--bare', me === null && 'sz-tbl__stage--watch')}>
          {active && round?.trump && !roundOver && (
            <div key={round.trump} className="sz-tbl__emblem">
              <SuitMark suit={round.trump} />
              <span className="sr-only">الطرنيب {SUIT_NAME_AR[round.trump]}</span>
            </div>
          )}
          {active && deal && !lanes && !roundOver && (
            <div key={deal.contract} className="sz-tbl__emblem">
              <ContractMark contract={deal.contract} />
            </div>
          )}

          {(me === null ? [2, 1, 3, 0] : [2, 1, 3]).map(seatPlate)}

          <div className="sz-tbl__centre">
            {lanes ? (
              <Lanes laid={lanes.laid} mine={legalIds} onLay={(id) => play(cardOf(id))} />
            ) : (
              active && (
                <TableTrick
                  places={[2, 1, 3, 0].map((position) => {
                    const seat = seatAt(position, me);
                    const id = trick.plays.find((played) => played.seat === seat)?.card;
                    return { position: SEAT_POSITIONS[position], seatName: seatName(table, seat), card: id ? cardOf(id) : undefined };
                  })}
                  winner={trick.winner === null ? null : SEAT_POSITIONS[(trick.winner - (me ?? 0) + 4) % 4]}
                  sweeping={trick.sweeping}
                  large={large}
                  departure={departure}
                />
              )
            )}
          </div>

          <div className={cn('sz-tbl__actions', centred && 'sz-tbl__actions--centre')} data-focus-group="actions" dir="rtl">
            {!active ? (
              <MatchResult table={table} />
            ) : roundOver && tarneeb && round ? (
              <RoundResult table={table} round={round} scores={tarneeb.match.scores} sides={sides} />
            ) : roundOver && deal ? (
              <DealResult deal={deal} rows={units} />
            ) : me !== null && table.seats[me].away ? (
              <>
                <p role="status">الحاسوب يلعب عنك</p>
                <button type="button" onClick={reclaim} disabled={busy} className="sz-tbl__go">
                  رجعت، أكمل اللعب
                </button>
              </>
            ) : auction ? (
              <AuctionPanel table={table} busy={busy} timeLeft={timeLeft} send={send} round={auction} />
            ) : trix?.choosing ? (
              <KingPanel table={table} busy={busy} timeLeft={timeLeft} send={send} king={trix.king} />
            ) : legal?.pass ? (
              <>
                <button type="button" disabled={busy} onClick={() => send({ type: 'pass' })} className="sz-tbl__go">
                  باس
                </button>
                <TurnClock ms={timeLeft} />
              </>
            ) : (
              <>
                <p>{legal && legal.cards.length > 0 ? 'دورك — نزّل ورقة' : statusText(table)}</p>
                {legal && legal.cards.length > 0 && <TurnClock ms={timeLeft} />}
              </>
            )}
          </div>

          {viewerWon(table) && <WinBurst marks={SUITS.map((suit) => <SuitMark key={suit} suit={suit} />)} />}

          {me !== null && (
            <TableHand cards={hand} large={large} legalIds={legalIds} selected={selected} onPress={startDrag} onTap={tapCard} />
          )}
        </div>
      </div>

      {me === null && (
        <p className="flex shrink-0 items-center justify-center gap-2 pb-3 pt-1 text-sm font-bold">
          <Eye className="size-4" aria-hidden />
          تشاهد الطاولة
          {!signedIn && (
            <a href={googleLoginHref(cardTablePath(game, table.code))} className="text-primary underline underline-offset-4">
              سجّل الدخول
            </a>
          )}
        </p>
      )}
      {syncError && (
        <p role="status" className="shrink-0 pb-3 text-center text-sm font-bold">
          تعذّر تحديث الطاولة، نعيد المحاولة تلقائياً…
        </p>
      )}
      {drag && <CardGhost drag={drag} ghostRef={ghostRef} large={large} />}
    </div>
  );
}
