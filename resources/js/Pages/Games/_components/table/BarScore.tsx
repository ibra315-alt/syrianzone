import React from 'react';

interface BarScoreProps {
  label: React.ReactNode;
  value: React.ReactNode;
  /** The player's own side, in the lamp's colour. */
  lamp?: boolean;
}

/** One number at the end of the band above a table. A new value pops in. */
export default function BarScore({ label, value, lamp }: BarScoreProps): React.ReactElement {
  return (
    <p className={`sz-bar__score ${lamp ? 'text-primary' : ''}`}>
      <span className="sz-bar__label">{label}</span>
      <b key={String(value)} dir="ltr" className="sz-bar__value">
        {value}
      </b>
    </p>
  );
}
