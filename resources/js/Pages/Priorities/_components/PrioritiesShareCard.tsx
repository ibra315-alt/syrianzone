import { forwardRef } from 'react';
import BrandShareFrame, { MADAR_DISPLAY_FONT, MADAR_DISPLAY_WEIGHT } from '@/Components/share/BrandShareFrame';
import type { ShareFormatChoice } from '@/Components/share/ShareImageDialog';
import type { ShareBrandTokens } from '@/Lib/theme';
import { headline, pointsOf, ranked, type Plan } from '../_lib/plan';
import { shareTile } from '../_lib/tiles';
import City, { type CityInk } from './City';
import Rosette, { type RosetteInk } from './Rosette';
import { TOPIC_ICONS } from './topicIcons';

interface Props {
  plan: Plan;
  themeId: string;
  format: ShareFormatChoice;
}

const inkOf = (tokens: ShareBrandTokens): RosetteInk => ({
  tile: (topicId) => shareTile(topicId, tokens.isDark),
  empty: tokens.mutedSurface,
  joint: tokens.ground,
  shade: tokens.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(23,26,46,0.12)',
});

const cityInkOf = (tokens: ShareBrandTokens): CityInk => ({
  tile: (topicId) => shareTile(topicId, tokens.isDark),
  light: tokens.ground,
  shade: tokens.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(23,26,46,0.14)',
  plot: tokens.mutedSurface,
  ground: tokens.ink,
});

/** The «أولويات سوريا» share card: the rosette, what the plan is called, and its top three files. */
const PrioritiesShareCard = forwardRef<HTMLDivElement, Props>(function PrioritiesShareCard({ plan, themeId, format }, ref) {
  const isStory = format === 'story';
  const result = headline(plan);

  return (
    <BrandShareFrame ref={ref} id="story-card-canvas" themeId={themeId} moduleLabel="أولويات سوريا" shareUrl="syrian.zone/priorities" format={format}>
      {(tokens) => {
        const flower = (
          <div style={{ width: isStory ? 196 : 178, flexShrink: 0 }}>
            <Rosette plan={plan} ink={inkOf(tokens)}>
              <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 4, maxWidth: isStory ? 64 : 46 }}>
                {result?.leaders.map((topic) => {
                  const Icon = TOPIC_ICONS[topic.id];
                  const size = (result.leaders.length === 1 ? 36 : 20) * (isStory ? 1 : 0.75);
                  return <Icon key={topic.id} width={size} height={size} color={shareTile(topic.id, tokens.isDark)} />;
                })}
              </span>
            </Rosette>
          </div>
        );
        const title = (
          <div style={{ flex: '1 1 auto', minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: tokens.primary }}>أولوياتي لسوريا</div>
            <div style={{ fontFamily: MADAR_DISPLAY_FONT, fontWeight: MADAR_DISPLAY_WEIGHT, fontSize: isStory ? 28 : 26, lineHeight: 1.2, marginTop: 4, color: tokens.ink }}>
              {result?.title}
            </div>
          </div>
        );

        return (
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: isStory ? 'space-between' : 'flex-start', gap: 16, flex: isStory ? '1 1 auto' : undefined }}>
            {isStory ? (
              <>
                {title}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>{flower}</div>
                  <City plan={plan} ink={cityInkOf(tokens)} />
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {title}
                {flower}
              </div>
            )}
            <div>
              {ranked(plan).slice(0, 3).map((topic) => (
                <div key={topic.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: isStory ? '7px 0' : '9px 0', borderTop: `1px solid ${tokens.border}` }}>
                  <span style={{ width: 11, height: 11, borderRadius: 3, flexShrink: 0, backgroundColor: shareTile(topic.id, tokens.isDark) }} />
                  <span style={{ flex: '1 1 auto', fontSize: 14, fontWeight: 700, lineHeight: 1.35, color: tokens.ink }}>{topic.name}</span>
                  <span style={{ fontFamily: MADAR_DISPLAY_FONT, fontWeight: MADAR_DISPLAY_WEIGHT, fontSize: 20, lineHeight: 1, color: tokens.ink, flexShrink: 0 }} dir="ltr">
                    {pointsOf(plan, topic.id)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      }}
    </BrandShareFrame>
  );
});

export default PrioritiesShareCard;
