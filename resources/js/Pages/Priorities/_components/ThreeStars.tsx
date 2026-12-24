const OUTER = 7.5;
const INNER = OUTER * 0.382;

const star = (cx: number, cy: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const reach = i % 2 ? INNER : OUTER;
    const angle = (i * Math.PI) / 5;
    return `${(cx + reach * Math.sin(angle)).toFixed(2)} ${(cy - reach * Math.cos(angle)).toFixed(2)}`;
  }).join(' L')} Z`;

// Along the rim of the rosette, whose centre is at 50 128 here.
const STARS = [-15, 0, 15]
  .map((degrees) => (degrees * Math.PI) / 180)
  .map((angle) => star(50 + 112 * Math.sin(angle), 128 - 112 * Math.cos(angle)))
  .join(' ');

/** The three stars of the flag over a finished rosette, as they stand over the eagle of the emblem. */
export default function ThreeStars({ colour }: { colour: string }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', top: '-14%', left: '25%', width: '50%' }}>
      <svg viewBox="0 0 100 28" style={{ display: 'block', width: '100%' }} xmlns="http://www.w3.org/2000/svg">
        <path d={STARS} fill={colour} />
      </svg>
    </div>
  );
}
