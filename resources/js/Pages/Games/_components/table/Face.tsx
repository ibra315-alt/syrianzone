import React from 'react';

/** How a player takes what just happened. */
export type Mood = 'calm' | 'happy' | 'sad';

const INK = '#2a1f1c';
const MOUTH: Record<Mood, string> = {
  calm: 'M20.6 30.2q3.4 2 6.8 0',
  happy: 'M19 29.2q5 1.4 10 0q-1 5.4-5 5.4t-5-5.4z',
  sad: 'M20.4 32q3.6-3 7.2 0',
};
/** Brows: level, up, or drawn together. */
const BROWS: Record<Mood, string> = {
  calm: 'M17.2 18.6q2.4-1.4 4.6-.4M26.2 18.2q2.2-1 4.6.4',
  happy: 'M17 17.4q2.6-2 4.8-.6M26.2 16.8q2.2-1.4 4.8.6',
  sad: 'M17.2 19.6q2.2-1.8 4.8-2.2M26 17.4q2.6.4 4.8 2.2',
};

interface Look {
  back: string;
  skin: string;
  clothes: string;
  /** The mouth, where a beard would hide the usual colour. */
  lips?: string;
  /** Hair, beard, glasses or a cap, drawn over the head. */
  over: React.ReactNode;
}

/** Karam, Hadi, Makdous and Nour, in the order of `castName`. */
const LOOKS: Look[] = [
  {
    back: '#f2b8a0',
    skin: '#dca67f',
    clothes: '#3b4a6b',
    // A cap worn backwards, with a tuft under its strap.
    over: (
      <>
        <path fill="#2b2220" d="M13 23.4c-.8-3-.6-5.4.2-7.2h2.6c-.8 2.2-1 4.4-.8 7.2zM35 23.4c.8-3 .6-5.4-.2-7.2h-2.6c.8 2.2 1 4.4.8 7.2z" />
        <path fill="#d9482f" d="M12.4 17.2C12.6 10 17.4 6.2 24 6.2S35.4 10 35.6 17.2c-3.4-1.6-7.4-2.4-11.6-2.4s-8.2.8-11.6 2.4z" />
        <path fill="#2b2220" d="M19.2 15.2c.6-2.6 2.4-3.8 4.8-3.8s4.2 1.2 4.8 3.8c-1.6-.4-8-.4-9.6 0z" />
        <path fill="none" stroke="#a83220" strokeWidth="1.5" strokeLinecap="round" d="M12.8 17.2c3.4-1.6 7.2-2.3 11.2-2.3s7.8.7 11.2 2.3" />
      </>
    ),
  },
  {
    back: '#a9cfc0',
    skin: '#e9b796',
    clothes: '#c2562e',
    // Short sides, a high quiff.
    over: (
      <>
        <path fill="#4a2f22" opacity=".55" d="M13.2 23c-1-4 .2-8 2.2-9.8l1.4 3c-1.4 1.8-2 4-2 6.8zM34.8 23c1-4-.2-8-2.2-9.8l-1.4 3c1.4 1.8 2 4 2 6.8z" />
        <path fill="#4a2f22" d="M15 16.6c-1.8-4.4.4-9.6 5.6-10.6 2-1.2 7-1.4 9.6.6 3.8.8 5 5 3 10-1.6-2.4-3.2-3.4-5-3.8-4 .8-8.8.6-11 1.2-1 .6-1.7 1.4-2.2 2.6z" />
        <path fill="none" stroke="#6b4632" strokeWidth="1" strokeLinecap="round" d="M19 11.6c2.4-2.4 6-3 9.4-2.2" />
      </>
    ),
  },
  {
    back: '#f6d08a',
    skin: '#d79f78',
    clothes: '#2f6f62',
    lips: '#e79a86',
    // Curls and a short beard.
    over: (
      <>
        <path fill="#2b2220" opacity=".9" d="M13.4 24.5c.4 7.4 4.6 11.3 10.6 11.3s10.2-3.9 10.6-11.3c-1.2 1.8-1.6 3.3-2.8 3.9-2.2-1.7-13.4-1.7-15.6 0-1.2-.6-1.6-2.1-2.8-3.9z" />
        <path fill="#2b2220" d="M13 21c-2.6-7.6 1.6-9 2.4-11.2 2 .4 2.8-2.4 5.4-2.4 2 0 2.8 1.2 4.8.4 2.2-.8 4 .6 5 2 2.8.4 4.4 2.6 4 5 1.6 1.8 1 4.4.4 6.2-1-2.6-2.2-4.4-3.6-5.4-4.6 1-11.2.8-14.8-.4-1.6 1-2.8 3-3.6 5.8z" />
      </>
    ),
  },
  {
    back: '#c9bfe6',
    skin: '#e2b08d',
    clothes: '#5b4a86',
    // Hair brushed to one side, and glasses.
    over: (
      <>
        <path fill="#1f1a1c" d="M13 22.4C11.2 13 15.6 6.8 24.4 6.8c7.2 0 12.4 5 10.6 15.6-.8-3.4-1.8-5.6-3.2-7-5.4.6-10.2-.6-13.2-3.2-.6 3.6-3.4 6.4-5.6 10.2z" />
        <g fill="none" stroke="#33272b" strokeWidth="1.2">
          <rect x="15.8" y="19.2" width="7.4" height="6.4" rx="2.4" />
          <rect x="24.8" y="19.2" width="7.4" height="6.4" rx="2.4" />
          <path d="M23.2 21.6q.8-.6 1.6 0" />
        </g>
      </>
    ),
  },
];

interface FaceProps {
  seat: number;
  mood?: Mood;
  /** For a picture: nothing moves while it is taken. */
  still?: boolean;
}

/** A computer player's portrait. It changes with what happens to them at the table. */
export default function Face({ seat, mood = 'calm', still = false }: FaceProps): React.ReactElement {
  const { back, skin, clothes, lips = '#8a3b2e', over } = LOOKS[seat];
  return (
    <svg viewBox="5 4 38 38" className={still ? 'sz-face' : `sz-face sz-face--${mood}`} aria-hidden="true">
      <rect width="48" height="48" fill={back} />
      <path fill={skin} d="M20 32h8v8h-8z" />
      <path fill={clothes} d="M4 49c1-9 9-12.4 15.5-12.4 1.5 2.6 7.5 2.6 9 0C35 36.6 43 40 44 49z" />
      <path fill={skin} d="M24 9.8c-6.8 0-10.8 5-10.8 12.2S17.6 35.8 24 35.8 34.8 29.2 34.8 22 30.8 9.8 24 9.8z" />
      <g className="sz-face__eyes" fill={INK}>
        <circle cx="19.6" cy="22.4" r="1.5" />
        <circle cx="28.4" cy="22.4" r="1.5" />
      </g>
      {over}
      <path fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" d={BROWS[mood]} />
      <path
        d={MOUTH[mood]}
        fill={mood === 'happy' ? '#fff' : 'none'}
        stroke={mood === 'happy' ? 'none' : lips}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
