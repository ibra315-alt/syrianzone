/** The glaze of each file: the `--tile-*` tokens of resources/css/app.css. */
const TOPIC_TILES = {
  economy: 'saffron',
  justice: 'indigo',
  housing: 'brick',
  security: 'olive',
  politics: 'aubergine',
  digital: 'turquoise',
} as const;

type TileName = (typeof TOPIC_TILES)[keyof typeof TOPIC_TILES];

const tileOf = (topicId: string): TileName => TOPIC_TILES[topicId as keyof typeof TOPIC_TILES] ?? 'saffron';

export const tileToken = (topicId: string): string => `var(--tile-${tileOf(topicId)})`;

/**
 * The same tokens as hex, for the share image: a picture is drawn from inline
 * colours, not from variables. A test keeps them equal to app.css.
 */
export const SHARE_TILES: Record<'light' | 'dark', Record<TileName, string>> = {
  light: {
    saffron: '#b57d08',
    indigo: '#3d4db0',
    brick: '#803734',
    olive: '#5c6e02',
    aubergine: '#955896',
    turquoise: '#1e9e9d',
  },
  dark: {
    saffron: '#c6911c',
    indigo: '#6474e8',
    brick: '#d65856',
    olive: '#548300',
    aubergine: '#ab52aa',
    turquoise: '#2da8a9',
  },
};

export const shareTile = (topicId: string, isDark: boolean): string =>
  SHARE_TILES[isDark ? 'dark' : 'light'][tileOf(topicId)];
