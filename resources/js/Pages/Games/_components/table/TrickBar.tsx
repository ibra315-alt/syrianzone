import React from 'react';
import { SUIT_NAME_AR, type Suit } from '@/Domain/games/cards';
import SuitMark from '@/Domain/games/SuitMark';
import { TARNEEB_HAND } from '../../_lib/tarneeb';
import { ScorePortal } from '../HeaderPortal';
import BarScore from './BarScore';

interface Side {
  label: string;
  score: number;
  tricks: number;
}

interface TrickBarProps {
  /** The side drawn at the start of the line, in the lamp's colour. */
  ours: Side;
  theirs: Side;
  contract: { value: number; ours: boolean; suit: Suit | null; from: string } | null;
}

/**
 * The round as a tug of war: thirteen tricks between the two scores, each side
 * filling from its own end, and the contract standing as a flag where the
 * bidder has to reach.
 */
export default function TrickBar({ ours, theirs, contract }: TrickBarProps): React.ReactElement {
  const flagEdge = contract?.ours ? 'insetInlineStart' : 'insetInlineEnd';
  return (
    <>
      <p className="sr-only">
        {contract
          ? `الطلب ${contract.value} ${contract.from}${contract.suit ? `، الطرنيب ${SUIT_NAME_AR[contract.suit]}` : ''}. أكلات ${ours.label} ${ours.tricks}، أكلات ${theirs.label} ${theirs.tricks}`
          : ''}
      </p>
      <ScorePortal>
        <div className="sz-bar">
          <BarScore label={ours.label} value={ours.score} lamp />
          <div className="sz-bar__track" aria-hidden="true">
            {Array.from({ length: TARNEEB_HAND }, (_, i) => (
              <span
                key={i}
                className={`sz-bar__trick ${
                  i < ours.tricks ? 'sz-bar__trick--ours' : i >= TARNEEB_HAND - theirs.tricks ? 'sz-bar__trick--theirs' : ''
                }`}
              />
            ))}
            {contract && (
              <span
                key={`${contract.value}${contract.suit ?? ''}`}
                className={`sz-bar__flag ${contract.ours ? 'sz-bar__flag--ours' : ''}`}
                style={{ [flagEdge]: `${(contract.value / TARNEEB_HAND) * 100}%` }}
              >
                {contract.value}
                {contract.suit && <SuitMark suit={contract.suit} className="size-3.5" />}
              </span>
            )}
          </div>
          <BarScore label={theirs.label} value={theirs.score} />
        </div>
      </ScorePortal>
    </>
  );
}
