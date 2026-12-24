import { forwardRef } from 'react';
import BrandShareFrame, { MADAR_DISPLAY_FONT, MADAR_DISPLAY_WEIGHT } from '@/Components/share/BrandShareFrame';
import type { ShareFormatChoice } from '@/Components/share/ShareImageDialog';
import { getGovernorateNameAr } from '@/Domain/geography/governorates';
import type { ShareBrandTokens } from '@/Lib/theme';
import { shareInk } from '../_lib/ink';
import { headline, pointsOf, ranked, type Plan } from '../_lib/plan';
import { shareSky } from '../_lib/sky';
import City from './City';
import Rosette from './Rosette';
import SkyPanel from './SkyPanel';
import StreetNames from './StreetNames';
import ThreeStars from './ThreeStars';
import { TOPIC_ICONS } from './topicIcons';

interface Props {
  plan: Plan;
  /** Tonight's moon, for the dark picture. */
  moonAngle: number;
  themeId: string;
  format: ShareFormatChoice;
}

function Scene({ plan, moonAngle, tokens, isStory }: Omit<Props, 'themeId' | 'format'> & { tokens: ShareBrandTokens; isStory: boolean }) {
  const ink = shareInk(tokens);
  const leaders = headline(plan)?.leaders ?? [];
  const size = isStory ? 206 : 150;
  const iconSize = (leaders.length === 1 ? 0.19 : 0.11) * size;

  return (
    <SkyPanel sky={shareSky(tokens.isDark, moonAngle)} ink={ink}
      style={isStory ? { margin: '0 -26px' } : { width: 214, flexShrink: 0, borderRadius: 16 }}>
      <div style={{ position: 'relative', width: size, margin: isStory ? '26px auto 0' : '0 auto' }}>
        <Rosette plan={plan} ink={ink} marked>
          <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 4, maxWidth: size * 0.34 }}>
            {leaders.map((topic) => {
              const Icon = TOPIC_ICONS[topic.id];
              return <Icon key={topic.id} width={iconSize} height={iconSize} color={ink.tile(topic.id)} />;
            })}
          </span>
        </Rosette>
        <ThreeStars colour={ink.sun} />
      </div>
      <div style={{ marginTop: isStory ? -14 : 6 }}>
        <City plan={plan} ink={ink} />
      </div>
    </SkyPanel>
  );
}

/** The «أولويات سوريا» share card: what the plan is called, and the rosette over its street, every file named. */
const PrioritiesShareCard = forwardRef<HTMLDivElement, Props>(function PrioritiesShareCard({ plan, moonAngle, themeId, format }, ref) {
  const isStory = format === 'story';
  const home = plan.governorate && getGovernorateNameAr(plan.governorate);

  return (
    <BrandShareFrame ref={ref} id="story-card-canvas" themeId={themeId} moduleLabel="أولويات سوريا" shareUrl="syrian.zone/priorities"
      footerLabel={home ? `من ${home}` : undefined} format={format}>
      {(tokens) => {
        const title = (
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: tokens.primary }}>أولوياتي لسوريا</div>
            <div style={{ fontFamily: MADAR_DISPLAY_FONT, fontWeight: MADAR_DISPLAY_WEIGHT, fontSize: isStory ? 28 : 25, lineHeight: 1.2, marginTop: 4, color: tokens.ink }}>
              {headline(plan)?.title}
            </div>
          </div>
        );
        const files = (
          <div>
            {ranked(plan).map((topic) => {
              const Icon = TOPIC_ICONS[topic.id];
              return (
                <div key={topic.id} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '5px 0', borderTop: `1px solid ${tokens.border}` }}>
                  <Icon width={17} height={17} color={shareInk(tokens).tile(topic.id)} style={{ flexShrink: 0 }} />
                  <span style={{ flex: '1 1 auto', fontSize: 14, fontWeight: 700, lineHeight: 1.35, color: tokens.ink }}>{topic.shortName}</span>
                  <span style={{ fontFamily: MADAR_DISPLAY_FONT, fontWeight: MADAR_DISPLAY_WEIGHT, fontSize: 20, lineHeight: 1, color: tokens.ink, flexShrink: 0 }}>
                    {pointsOf(plan, topic.id)}
                  </span>
                </div>
              );
            })}
          </div>
        );
        const scene = <Scene plan={plan} moonAngle={moonAngle} tokens={tokens} isStory={isStory} />;

        return isStory ? (
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, flex: '1 1 auto' }}>
            {title}
            <div>
              {scene}
              <div style={{ margin: '12px -26px 0' }}>
                <StreetNames plan={plan} size={14.5} ink={tokens.ink} muted={tokens.muted} />
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'stretch', gap: 20, flex: '1 1 auto' }}>
            <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              {title}
              {files}
            </div>
            {scene}
          </div>
        );
      }}
    </BrandShareFrame>
  );
});

export default PrioritiesShareCard;
