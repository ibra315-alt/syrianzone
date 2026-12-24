import { TOPICS } from '../data';
import type { SceneInk } from '../_lib/ink';
import { pointsOf, type Plan } from '../_lib/plan';
import { TOPIC_ICONS } from './topicIcons';

interface Props {
  plan: Plan;
  /** Text size of a name in pixels; its points are half as large again. */
  size: number;
  ink: string;
  muted: string;
  /** The colours of the files: each icon then stands in for its name, under a street too small for words. */
  tile?: SceneInk['tile'];
}

/** Each building's file and its points, set under it. The rosette's label says the same to a screen reader. */
export default function StreetNames({ plan, size, ink, muted, tile }: Props) {
  return (
    <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${TOPICS.length}, minmax(0, 1fr))`, padding: '0 3.5%', textAlign: 'center', whiteSpace: 'nowrap' }}>
      {TOPICS.map((topic) => {
        const Icon = TOPIC_ICONS[topic.id];
        return (
          <div key={topic.id}>
            {tile
              ? <div style={{ display: 'flex', justifyContent: 'center' }}><Icon width={size * 1.2} height={size * 1.2} color={tile(topic.id)} /></div>
              : <div style={{ fontSize: size, fontWeight: 600, lineHeight: 1.4, color: muted }}>{topic.shortName}</div>}
            <div style={{ fontSize: size * (tile ? 1.1 : 1.5), fontWeight: 700, lineHeight: 1.2, color: ink }}>{pointsOf(plan, topic.id)}</div>
          </div>
        );
      })}
    </div>
  );
}
