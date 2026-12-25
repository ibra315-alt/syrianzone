import React from 'react';
import type { Card } from '@/Domain/games/cards';
import { cn } from '@/Lib/utils';
import type { useCardFlight } from '../../_lib/cardFlight';
import { useSoundOn } from '../../_lib/useSoundOn';
import { TrickSlot, type SeatPosition } from './TableParts';

interface TableTrickProps {
  /** In reading order: opposite, left, right, then the player. */
  places: { position: SeatPosition; seatName: string; card?: Card }[];
  /** The place that took a finished trick. */
  winner: SeatPosition | null;
  /** The finished trick is sliding to its winner. */
  sweeping: boolean;
  large: boolean;
  departure?: ReturnType<typeof useCardFlight>['departure'];
}

/** The four cards of a trick around the middle of the table. */
export default function TableTrick({ places, winner, sweeping, large, departure }: TableTrickProps): React.ReactElement {
  useSoundOn(sweeping, 'sweep');
  return (
    <div
      className={cn('sz-tbl__trick', winner && 'sz-tbl__trick--won', winner && sweeping && `sz-tbl__trick--to-${winner}`)}
      role="group"
      aria-label="الطاولة"
    >
      {places.map(({ position, seatName, card }) => (
        <TrickSlot
          key={position}
          position={position}
          seatName={seatName}
          card={card}
          win={winner === position}
          large={large}
          departure={position === 's' ? departure : undefined}
        />
      ))}
    </div>
  );
}
