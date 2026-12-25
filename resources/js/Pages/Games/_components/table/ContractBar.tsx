import React from 'react';
import { CourtMark } from '@/Domain/games/SuitMark';
import { cn } from '@/Lib/utils';
import { CONTRACTS, CONTRACT_INFO, type Contract } from '../../_lib/trix';
import { ScorePortal } from '../HeaderPortal';
import BarScore from './BarScore';
import ContractMark from './ContractMark';

interface ContractBarProps {
  start: { label: string; value: React.ReactNode; king?: boolean };
  end: { label: string; value: React.ReactNode };
  /** Contracts this kingdom has not finished. */
  remaining: readonly Contract[];
  current: Contract | null;
  /** The whole band as one sentence, for a screen reader. */
  summary: string;
}

/** The kingdom above the table: five contracts, the one being played lit and named, the played ones spent. */
export default function ContractBar({ start, end, remaining, current, summary }: ContractBarProps): React.ReactElement {
  return (
    <>
      <p className="sr-only">{summary}</p>
      <ScorePortal>
        <div className="sz-bar">
          <BarScore
            lamp
            label={
              <>
                {start.label}
                {start.king && <CourtMark rank={13} className="ms-1 inline size-3 align-[-0.1em]" />}
              </>
            }
            value={start.value}
          />
          <div className="sz-bar__contracts" aria-hidden="true">
            {CONTRACTS.map((contract) => (
              <span
                key={contract}
                title={CONTRACT_INFO[contract].name}
                className={cn(
                  'sz-bar__contract',
                  contract === current ? 'sz-bar__contract--now' : !remaining.includes(contract) && 'sz-bar__contract--spent',
                )}
              >
                <ContractMark contract={contract} />
                {contract === current && <span className="sz-bar__contract-name">{CONTRACT_INFO[contract].name}</span>}
              </span>
            ))}
          </div>
          <BarScore label={end.label} value={end.value} />
        </div>
      </ScorePortal>
    </>
  );
}
