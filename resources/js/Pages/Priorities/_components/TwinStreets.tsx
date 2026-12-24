import type { CSSProperties } from 'react';
import type { SceneInk } from '../_lib/ink';
import type { Plan } from '../_lib/plan';
import type { Sky } from '../_lib/sky';
import City from './City';
import Rosette from './Rosette';
import SkyPanel from './SkyPanel';

interface Props {
  plans: readonly [Plan, Plan];
  sky: Omit<Sky, 'clock'> | null;
  ink: SceneInk;
  /** How much of its half each rosette takes. */
  rosette?: string;
  className?: string;
  style?: CSSProperties;
}

/** Two plans as two streets on one ground, under the same sky. */
export default function TwinStreets({ plans, sky, ink, rosette = '58%', className, style }: Props) {
  return (
    <SkyPanel sky={sky} ink={ink} between className={className} style={style}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
        {plans.map((plan, i) => (
          <div key={i}>
            <div style={{ width: rosette, margin: '14px auto 0' }}>
              <Rosette plan={plan} ink={ink} />
            </div>
            <City plan={plan} ink={ink} beside={plans[1 - i]} />
          </div>
        ))}
      </div>
    </SkyPanel>
  );
}
