import React from 'react';
import { Plus } from 'lucide-react';
import type { CardTable } from '@/Domain/cards/types';
import type { Suit } from '@/Domain/games/cards';
import SuitMark from '@/Domain/games/SuitMark';
import { cn } from '@/Lib/utils';
import { screenPosition, seatAt, unitOf } from '../../_lib/cardOnline';
import { SEAT_POSITIONS } from '../table/TableParts';
import { CardHandleLink } from './parts';
import './waiting.css';

const SUITS: Suit[] = ['S', 'H', 'D', 'C'];

/** How a seat relates to the viewer: partner, right, left, or nothing for a spectator. */
function relation(table: CardTable, seat: number): string | null {
  const me = table.my_seat;
  if (me === null || seat === me) return seat === me ? 'أنت' : null;
  const position = screenPosition(seat, me);
  if (position === 2) return table.teams ? 'شريكك' : 'قبالك';
  return position === 1 ? 'يمينك' : 'يسارك';
}

interface WaitingSeatsProps {
  table: CardTable;
  busy: boolean;
  canSit: boolean;
  onSit: (seat: number) => void;
}

/** A waiting table: four seats around it, partners in one colour, each empty one a button to sit down. */
export default function WaitingSeats({ table, busy, canSit, onSit }: WaitingSeatsProps): React.ReactElement {
  const me = table.my_seat;
  const seatPlace = (position: number) => {
    const seat = seatAt(position, me);
    const { player } = table.seats[seat];
    const rel = relation(table, seat);
    const team = table.teams ? (seat % 2 === 0 ? 'الفريق الأول' : 'الفريق الثاني') : null;
    const about = [rel, seat === table.creator_seat ? 'صاحب الطاولة' : null, team].filter(Boolean).join('، ');
    const ours = table.teams ? unitOf(table, seat) === unitOf(table, me ?? 0) : seat === me;
    return (
      <div key={position} className={cn('sz-wait__seat', `sz-wait__seat--${SEAT_POSITIONS[position]}`, ours && 'sz-wait__seat--ours')} dir="rtl">
        {player ? (
          <>
            <span className="sz-wait__chip" aria-hidden="true">
              {player.handle.charAt(0).toUpperCase()}
            </span>
            <span className="max-w-full truncate" dir="auto">
              <CardHandleLink game={table.game} player={player} />
            </span>
            <span className="sr-only">{about}</span>
          </>
        ) : canSit ? (
          <button type="button" disabled={busy} onClick={() => onSit(seat)} className="sz-wait__sit">
            <span className="sz-wait__chip sz-wait__chip--empty">
              <Plus aria-hidden />
            </span>
            {me === null ? 'اجلس هنا' : 'انتقل هنا'}
            <span className="sr-only">{about}</span>
          </button>
        ) : (
          <>
            <span className="sz-wait__chip sz-wait__chip--empty" aria-hidden="true" />
            مقعد فارغ
            <span className="sr-only">{about}</span>
          </>
        )}
      </div>
    );
  };
  return (
    <div className="sz-wait" dir="ltr" aria-label="مقاعد الطاولة" role="group">
      <div className="sz-wait__table" aria-hidden="true">
        {SUITS.map((suit) => (
          <SuitMark key={suit} suit={suit} />
        ))}
      </div>
      {[2, 1, 3, 0].map(seatPlace)}
    </div>
  );
}
