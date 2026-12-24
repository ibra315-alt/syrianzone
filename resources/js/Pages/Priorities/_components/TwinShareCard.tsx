import { forwardRef } from 'react';
import BrandShareFrame, { MADAR_DISPLAY_FONT, MADAR_DISPLAY_WEIGHT } from '@/Components/share/BrandShareFrame';
import type { ShareFormatChoice } from '@/Components/share/ShareImageDialog';
import { getGovernorateNameAr } from '@/Domain/geography/governorates';
import type { ShareBrandTokens } from '@/Lib/theme';
import { TOPICS } from '../data';
import { shareInk } from '../_lib/ink';
import { INVITER, agreement, pointsOf, type Plan } from '../_lib/plan';
import { shareSky } from '../_lib/sky';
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

/** Which file each colour is, for the square picture, which has no room for the points. */
function ColourKey({ tokens }: { tokens: ShareBrandTokens }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      {TOPICS.map((topic) => (
        <span key={topic.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: tokens.ink }}>
          <span style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: shareInk(tokens).tile(topic.id) }} />
          {topic.shortName}
        </span>
      ))}
    </div>
  );
}

/** Two finished plans in one picture: both streets on one ground, and how far they agree. */
const TwinShareCard = forwardRef<HTMLDivElement, Props>(function TwinShareCard({ mine, theirs, moonAngle, themeId, format }, ref) {
  const isStory = format === 'story';

  return (
    <BrandShareFrame ref={ref} id="story-card-canvas" themeId={themeId} moduleLabel="أولويات سوريا" shareUrl="syrian.zone/priorities" format={format}>
      {(tokens) => (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: isStory ? 12 : 6, flex: '1 1 auto' }}>
          <div>
            {isStory && <div style={{ fontSize: 14, fontWeight: 700, color: tokens.primary }}>أولوياتنا لسوريا</div>}
            <div style={{ fontFamily: MADAR_DISPLAY_FONT, fontWeight: MADAR_DISPLAY_WEIGHT, fontSize: 30, lineHeight: 1.2, marginTop: isStory ? 4 : 0, color: tokens.ink }}>
              اتفقنا على {agreement(mine, theirs)}%
            </div>
          </div>
          <div>
            <TwinStreets plans={[mine, theirs]} sky={shareSky(tokens.isDark, moonAngle)} ink={shareInk(tokens)}
              rosette={isStory ? '64%' : '40%'} style={{ margin: '0 -26px' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', marginTop: 10 }}>
              <Owner name="أنا" plan={mine} tokens={tokens} inline={!isStory} />
              <Owner name={INVITER} plan={theirs} tokens={tokens} inline={!isStory} />
            </div>
          </div>
          {isStory ? <PointsFacing mine={mine} theirs={theirs} tokens={tokens} /> : <ColourKey tokens={tokens} />}
        </div>
      )}
    </BrandShareFrame>
  );
});

export default TwinShareCard;
