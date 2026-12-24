import type { Topic } from '../data';
import { headline, pointsOf, remaining, type Plan } from '../_lib/plan';
import { tileToken } from '../_lib/tiles';
import { TOPIC_ICONS } from './topicIcons';

/** The heart of the large rosette: the file under the pointer, else what is left to spend, else the winner. */
export default function RosetteHeart({ plan, pointed }: { plan: Plan; pointed: Topic | null }) {
  const result = headline(plan);

  if (result && !pointed) {
    const size = result.leaders.length === 1 ? 'size-11' : 'size-6';
    return (
      <span className="flex max-w-20 flex-wrap justify-center gap-1.5">
        {result.leaders.map((topic) => {
          const Icon = TOPIC_ICONS[topic.id];
          return <Icon key={topic.id} className={size} style={{ color: `hsl(${tileToken(topic.id)})` }} aria-hidden="true" />;
        })}
      </span>
    );
  }

  return (
    <span className="leading-none" aria-hidden="true">
      <span className="sz-display block text-[2.5rem] leading-none tabular-nums text-foreground">
        {pointed ? pointsOf(plan, pointed.id) : remaining(plan)}
      </span>
      <span className="mt-1 block text-sm font-semibold text-muted-foreground">{pointed ? pointed.shortName : 'باقية'}</span>
    </span>
  );
}
