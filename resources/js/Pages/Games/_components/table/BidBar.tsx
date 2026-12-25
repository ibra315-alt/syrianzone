import React from 'react';
import { points } from '../../_lib/points';
import { TARNEEB_HAND } from '../../_lib/tarneeb';
import { ScorePortal } from '../HeaderPortal';
import BarScore from './BarScore';
import TrickTrack from './TrickTrack';

interface BidBarProps {
  score: number;
  /** What the reader said, once they have. */
  bid: number | null;
  /** Tricks the reader took, and tricks that went to anybody else. */
  taken: number;
  gone: number;
  /** All the bids said so far, together. */
  said: number;
}

/**
 * The reader's own round in طرنيب 41: their tricks climbing to their bid while
 * everybody else's come from the other end, and how much of the thirteen the
 * table has asked for.
 */
export default function BidBar({ score, bid, taken, gone, said }: BidBarProps): React.ReactElement {
  return (
    <>
      <p className="sr-only">{bid === null ? '' : `طلبك ${bid}، وأكلاتك ${taken}. مجموع الطلبات ${said}`}</p>
      <ScorePortal>
        <div className="sz-bar">
          <BarScore label="أنت" value={points(score)} lamp />
          <TrickTrack ours={taken} theirs={gone} flag={bid === null ? null : { value: bid, ours: true }} />
          <BarScore label="الطلبات" value={`${said}/${TARNEEB_HAND}`} />
        </div>
      </ScorePortal>
    </>
  );
}
