import React from 'react';
import { cn } from '@/Lib/utils';
import { castName } from '../../_lib/cast';
import { RIVALS } from '../../_lib/duelMatch';
import Face from '../table/Face';
import './duel.css';

interface RivalTrackProps {
  /** Which of the three sits across the board. */
  rival: number;
  /** The one across has just been beaten too. */
  beaten: boolean;
  /** What the reader plays with. */
  mark: React.ReactNode;
}

/** The three to beat, in order: the reader's mark lands on everyone who lost their seat. */
export default function RivalTrack({ rival, beaten, mark }: RivalTrackProps): React.ReactElement {
  return (
    <ol className="sz-rivals">
      {RIVALS.map((face, i) => {
        const done = i < rival || (i === rival && beaten);
        return (
          <li key={face} className={cn('sz-rivals__one', i === rival && 'sz-rivals__one--now', i > rival && 'sz-rivals__one--next')}>
            <Face seat={face} mood={done ? 'sad' : 'calm'} />
            {done && (
              <span className="sz-rivals__mark">{mark}</span>
            )}
            <span className="sr-only">
              {castName(face)}
              {done ? '، خسر' : i === rival ? '، الآن' : ''}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
