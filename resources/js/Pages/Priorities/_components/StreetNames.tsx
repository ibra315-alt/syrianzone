import { TOPICS } from '../data';
import { pointsOf, type Plan } from '../_lib/plan';

interface Props {
  plan: Plan;
  /** Text size of a name in pixels; its points are half as large again. */
  size: number;
  ink: string;
  muted: string;
}

/** Each building's file and its points, set under it. The rosette's label says the same to a screen reader. */
export default function StreetNames({ plan, size, ink, muted }: Props) {
  return (
    <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${TOPICS.length}, minmax(0, 1fr))`, padding: '0 3.5%', textAlign: 'center', whiteSpace: 'nowrap' }}>
      {TOPICS.map((topic) => (
        <div key={topic.id}>
          <div style={{ fontSize: size, fontWeight: 600, lineHeight: 1.4, color: muted }}>{topic.shortName}</div>
          <div style={{ fontSize: size * 1.5, fontWeight: 700, lineHeight: 1.2, color: ink }}>{pointsOf(plan, topic.id)}</div>
        </div>
      ))}
    </div>
  );
}
