import { forwardRef } from 'react';
import BrandShareFrame, { MADAR_DISPLAY_FONT, MADAR_DISPLAY_WEIGHT } from '@/Components/share/BrandShareFrame';
import type { ShareFormatChoice } from '@/Components/share/ShareImageDialog';
import { getGovernorateNameAr } from '@/Domain/geography/governorates';
import type { ShareBrandTokens } from '@/Lib/theme';
import { TOPICS } from '../data';
import { shareInk } from '../_lib/ink';
import { INVITER, agreement, pointsOf, type Plan } from '../_lib/plan';
import { shareSky } from '../_lib/sky';
import StreetNames from './StreetNames';
import { TOPIC_ICONS } from './topicIcons';
import TwinStreets from './TwinStreets';

interface Props {
  mine: Plan;
  theirs: Plan;
  /** Tonight's moon, for the dark picture. */
  moonAngle: number;
  themeId: string;
  format: ShareFormatChoice;
}

function Owner({ name, plan, tokens, inline }: { name: string; plan: Plan; tokens: ShareBrandTokens; inline: boolean }) {
  return (
    <div style={{ textAlign: 'center', fontSize: 14, fontWeight: 700, lineHeight: 1.4, color: tokens.ink }}>
      {name}
      {plan.governorate && (
        <span style={{ display: inline ? 'inline' : 'block', fontSize: 12.5, fontWeight: 600, color: tokens.muted }}> من {getGovernorateNameAr(plan.governorate)}</span>
      )}
    </div>
  );
}

/** Each file between the points the two gave it, the bars growing away from its name. */
function PointsFacing({ mine, theirs, tokens }: { mine: Plan; theirs: Plan; tokens: ShareBrandTokens }) {
  const { tile } = shareInk(tokens);
  const most = Math.max(1, ...TOPICS.flatMap((topic) => [pointsOf(mine, topic.id), pointsOf(theirs, topic.id)]));
  const bar = (plan: Plan, id: string, towards: 'flex-start' | 'flex-end') => (
    <div style={{ display: 'flex', justifyContent: towards }}>
      <span style={{ height: 9, borderRadius: 3, width: `${(pointsOf(plan, id) / most) * 100}%`, backgroundColor: tile(id) }} />
    </div>
  );
  const points = (plan: Plan, id: string) => (
    <span style={{ fontSize: 13, fontWeight: 700, textAlign: 'center', color: tokens.ink }}>{pointsOf(plan, id)}</span>
  );

  return (
    <div>
      {TOPICS.map((topic) => (
        <div key={topic.id} style={{ display: 'grid', gridTemplateColumns: '24px 1fr 62px 1fr 24px', alignItems: 'center', gap: 6, height: 22 }}>
          {points(mine, topic.id)}
          {bar(mine, topic.id, 'flex-end')}
          <span style={{ fontSize: 12.5, fontWeight: 600, textAlign: 'center', color: tokens.muted }}>{topic.shortName}</span>
          {bar(theirs, topic.id, 'flex-start')}
          {points(theirs, topic.id)}
        </div>
      ))}
    </div>
  );
}

/** Which file each icon is, for the square picture, whose streets are too small for names. */
function FileKey({ tokens }: { tokens: ShareBrandTokens }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      {TOPICS.map((topic) => {
        const Icon = TOPIC_ICONS[topic.id];
        return (
          <span key={topic.id} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 600, color: tokens.ink }}>
            <Icon width={14} height={14} color={shareInk(tokens).tile(topic.id)} style={{ flexShrink: 0 }} />
            {topic.shortName}
          </span>
        );
      })}
    </div>
  );
}

/** Two finished plans in one picture: both streets on one ground, and how far they agree. */
const TwinShareCard = forwardRef<HTMLDivElement, Props>(function TwinShareCard({ mine, theirs, moonAngle, themeId, format }, ref) {
  const isStory = format === 'story';
  const percent = `${agreement(mine, theirs)}%`;
  const display = { fontFamily: MADAR_DISPLAY_FONT, fontWeight: MADAR_DISPLAY_WEIGHT, fontSize: 30, lineHeight: 1.2 };

  return (
    <BrandShareFrame ref={ref} id="story-card-canvas" themeId={themeId} moduleLabel="أولويات سوريا" shareUrl="syrian.zone/priorities" format={format}>
      {(tokens) => (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: isStory ? 12 : 6, flex: '1 1 auto' }}>
          {isStory && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: tokens.primary }}>أولوياتنا لسوريا</div>
              <div style={{ ...display, marginTop: 4, color: tokens.ink }}>اتفقنا على {percent}</div>
            </div>
          )}
          <div style={{ position: 'relative' }}>
            <TwinStreets plans={[mine, theirs]} sky={{ ...shareSky(tokens.isDark, moonAngle), ...(!isStory && { sun: null, moon: null }) }} ink={shareInk(tokens)}
              rosette={isStory ? '64%' : '46%'} style={{ margin: '0 -26px' }} />
            {!isStory && (
              <div style={{ position: 'absolute', top: 32, left: 0, right: 0, textAlign: 'center', color: tokens.ink }}>
                <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.4 }}>اتفقنا على</div>
                {/* The Arabic letter mark sets the sign where it stands after words. */}
                <div style={{ ...display, fontSize: 36 }}>{`\u061c${percent}`}</div>
              </div>
            )}
            {!isStory && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', margin: '6px -26px 0' }}>
                {[mine, theirs].map((plan, i) => (
                  <StreetNames key={i} plan={plan} size={12} ink={tokens.ink} muted={tokens.muted} tile={shareInk(tokens).tile} />
                ))}
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', marginTop: isStory ? 10 : 6 }}>
              <Owner name="أنا" plan={mine} tokens={tokens} inline={!isStory} />
              <Owner name={INVITER} plan={theirs} tokens={tokens} inline={!isStory} />
            </div>
          </div>
          {isStory ? <PointsFacing mine={mine} theirs={theirs} tokens={tokens} /> : <FileKey tokens={tokens} />}
        </div>
      )}
    </BrandShareFrame>
  );
});

export default TwinShareCard;
