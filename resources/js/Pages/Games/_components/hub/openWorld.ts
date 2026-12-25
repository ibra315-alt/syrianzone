import type { MouseEvent } from 'react';
import { prefersStill } from '../../_lib/cardFlight';

interface OpensWorld {
  viewTransition: boolean;
  onClick: (event: MouseEvent<Element>) => void;
}

/** A tile grows into the page of its game, as an app opens from its icon. The page has the same name in `world.css`. */
export const openWorld = (): OpensWorld => ({
  viewTransition: !prefersStill(),
  onClick: ({ currentTarget }) => (currentTarget as HTMLElement).style.setProperty('view-transition-name', 'sz-world'),
});
