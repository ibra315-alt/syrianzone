import type { ReactNode } from 'react';
import type { SceneInk } from '../_lib/ink';

/* Every landmark is drawn upwards from the middle of the ground line (0, 0),
   up to 150 high. Its lower half is mostly behind the street, so what tells it
   apart is near the top. */

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${-h} h${-w} Z`;

const arch = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y} v${-(h - w / 2)} a${w / 2} ${w / 2} 0 0 1 ${w} 0 v${h - w / 2} Z`;

const dome = (x: number, y: number, w: number, h: number) => `M${x} ${y} a${w / 2} ${h} 0 0 1 ${w} 0 Z`;

/** A wall with teeth along its top. */
const battlements = (x: number, y: number, w: number, h: number, tooth = 4) => {
  const teeth = Math.floor(w / (tooth * 2));
  return `${box(x, y, w, h)} ${Array.from({ length: teeth + 1 }, (_, i) => box(x + i * tooth * 2 - (i === teeth ? Math.max(0, x + i * tooth * 2 + tooth - x - w) : 0), y - h, tooth, tooth)).join(' ')}`;
};

const column = (x: number, y: number, h: number, w = 7) =>
  `${box(x - w / 2, y, w, h - 5)} ${box(x - w / 2 - 2, y - h + 5, w + 4, 5)}`;

const Part = ({ d }: { d: string }) => <path d={d} fillRule="evenodd" />;

function Noria({ x, y, r }: { x: number; y: number; r: number }) {
  const spokes = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 12);
  const buckets = Array.from({ length: 30 }, (_, i) => (i * Math.PI) / 15);
  return (
    <g fill="none">
      <circle cx={x} cy={y} r={r} strokeWidth={4.5} />
      <circle cx={x} cy={y} r={r * 0.78} strokeWidth={2} />
      <circle cx={x} cy={y} r={r * 0.32} strokeWidth={2} />
      <circle cx={x} cy={y} r={r * 0.08} strokeWidth={r * 0.16} />
      <path strokeWidth={2.2} d={spokes.map((a) => {
        const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r];
        return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
      }).join(' ')} />
      <path strokeWidth={3} d={buckets.map((a) => {
        const at = (k: number, turn: number) => `${(x + Math.cos(a + turn) * k).toFixed(1)} ${(y + Math.sin(a + turn) * k).toFixed(1)}`;
        return `M${at(r, 0)} L${at(r + 6, 0.05)}`;
      }).join(' ')} />
    </g>
  );
}

const Olive = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-4 0 C-1 -14 -8 -22 -13 -32 L-8 -34 C-4 -26 -1 -24 1 -24 C3 -30 8 -32 13 -38 L17 -34 C10 -26 5 -20 5 0 Z" />
    {[[-27, -38, 9], [-17, -46, 12], [-4, -54, 13], [12, -52, 13], [25, -43, 10], [31, -35, 7], [-8, -40, 12], [10, -38, 12]].map(([cx, cy, r]) => (
      <circle key={cx} cx={cx} cy={cy} r={r} />
    ))}
  </g>
);

const Palm = ({ x, h }: { x: number; h: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d={`M-3 0 Q0 ${-h / 2} -1 ${-h} h4 Q5 ${-h / 2} 4 0 Z`} />
    {[-78, -40, -8, 40, 78, 118, -118].map((turn) => (
      <path key={turn} transform={`translate(1 ${-h}) rotate(${turn})`} d="M-2 0 Q-7 -16 0 -31 Q5 -16 2 0 Z" />
    ))}
  </g>
);

/** The landmark of each governorate, by its id in resources/data/governorates.json. */
export const LANDMARKS: Record<string, ReactNode> = {
  // The Umayyad Mosque: the gable of its transept, the Dome of the Eagle, two of its minarets.
  damascus: (
    <>
      <Part d={box(-112, 0, 224, 56)} />
      <Part d={`M-28 0 V-84 L0 -98 L28 -84 V0 Z ${[-17, -5, 7].map((x) => arch(x, -62, 10, 17)).join(' ')}`} />
      <Part d={`${box(-20, -92, 40, 14)} ${[-15, -5, 5].map((x) => arch(x + 2, -95, 5, 8)).join(' ')}`} />
      <Part d={dome(-19, -106, 38, 29)} />
      <Part d="M-1 -134 h2 v-13 h-2 Z" />
      <Part d={`${box(-103, 0, 18, 96)} ${box(-107, -96, 26, 4)} ${box(-100, -100, 12, 20)} ${box(-103, -120, 18, 3)} ${box(-98, -123, 8, 8)} ${dome(-100, -131, 12, 12)} ${arch(-97, -76, 6, 14)}`} />
      <Part d={`${box(84, 0, 20, 92)} ${box(80, -92, 28, 4)} ${box(88, -96, 12, 26)} ${box(85, -122, 18, 3)} M88.5 -125 h11 L94 -149 Z ${arch(91, -72, 6, 14)}`} />
    </>
  ),
  // The Citadel: the walls on the mound, and the great gate block.
  aleppo: (
    <>
      <Part d="M-172 0 C-138 -10 -122 -52 -104 -72 H104 C122 -52 138 -10 172 0 Z" />
      <Part d={battlements(-104, -70, 208, 20)} />
      <Part d={battlements(-104, -70, 24, 30)} />
      <Part d={battlements(-62, -70, 20, 28)} />
      <Part d={battlements(80, -70, 24, 30)} />
      <Part d={`${battlements(-24, -56, 56, 66)} ${[-15, 1, 17].map((x) => arch(x, -99, 6, 11)).join(' ')}`} />
      <Part d={`${box(52, -88, 13, 40)} ${box(49, -128, 19, 3)} ${box(54, -131, 9, 7)} ${dome(54, -138, 9, 7)}`} />
    </>
  ),
  // Palmyra: the monumental arch and the great colonnade.
  homs: (
    <>
      <Part d={`${box(-34, 0, 68, 128)} ${arch(-18, 0, 36, 106)}`} />
      <Part d={box(-38, -122, 76, 7)} />
      {[-67, 33].map((x) => <Part key={x} d={`${box(x, 0, 34, 90)} ${arch(x + 9, 0, 16, 62)} ${arch(x + 12, -68, 10, 13)}`} />)}
      <Part d={`${box(-69, -88, 34, 5)} ${box(35, -88, 34, 5)}`} />
      {[86, 106, 126, 146].map((x) => <Part key={x} d={column(x, 0, 96)} />)}
      <Part d={box(80, -96, 72, 7)} />
      {[-86, -106].map((x) => <Part key={x} d={column(x, 0, 96)} />)}
      <Part d={box(-112, -96, 32, 7)} />
      <Part d={`${column(-128, 0, 96)} ${box(-150, 0, 7, 62)}`} />
    </>
  ),
  // The norias, and the aqueduct they lift the Orontes into.
  hama: (
    <>
      <Part d={`${box(30, 0, 170, 104)} ${[42, 73, 104, 135, 166].map((x) => `M${x} 0 V-66 Q${x} -82 ${x + 10} -92 Q${x + 20} -82 ${x + 20} -66 V0 Z`).join(' ')}`} />
      <Part d="M-52 0 L-40 -78 h12 L-16 0 Z M-152 0 L-144 -52 h10 L-126 0 Z" />
      <Noria x={-34} y={-81} r={60} />
      <Noria x={-139} y={-54} r={36} />
    </>
  ),
  // The Roman arch of Laodicea, with the palms of the shore.
  latakia: (
    <>
      <Part d={`${box(-42, 0, 84, 106)} ${arch(-23, 0, 46, 88)}`} />
      <Part d={`${box(-47, -98, 94, 6)} ${box(-47, -52, 20, 4)} ${box(27, -52, 20, 4)}`} />
      <Part d={`M-30 -106 L0 -120 L30 -106 Z`} />
      <Part d={dome(-24, -112, 48, 24)} />
      {[76, 94, 112, 130].map((x) => <Part key={x} d={column(x, 0, 84)} />)}
      <Part d={`${box(70, -84, 66, 7)} ${box(67, -91, 72, 3)}`} />
      <Palm x={-86} h={96} />
      <Palm x={-124} h={74} />
    </>
  ),
  // Arwad: the houses and the fort on the island, and a boat off its shore.
  tartus: (
    <>
      <Part d="M-176 0 C-160 -30 -130 -40 -90 -42 H30 C58 -40 70 -24 80 0 Z" />
      {[[-150, 22, 44], [-128, 26, 58], [-102, 22, 72], [-8, 24, 74], [16, 22, 58], [36, 20, 44]].map(([x, w, h]) => (
        <Part key={x} d={`${box(x, 0, w, h)} ${box(x + 5, -h + 14, 4, 6)} ${box(x + w - 9, -h + 14, 4, 6)}`} />
      ))}
      <Part d={battlements(-82, 0, 76, 88)} />
      <Part d={`${battlements(-88, 0, 22, 106)} ${battlements(-22, 0, 22, 102)} ${arch(-50, -60, 12, 18)}`} />
      <Part d="M108 0 V-134 h3 V0 Z M113 -132 C150 -96 158 -58 154 -28 H113 Z M106 -118 C92 -84 86 -56 88 -28 H106 Z" />
      <Part d="M78 -22 H164 C158 -8 150 0 142 0 H98 C88 0 82 -8 78 -22 Z" />
    </>
  ),
  // The suspension bridge over the Euphrates.
  'deir-ez-zor': (
    <>
      {[-138, -46, 46, 138].map((x) => (
        <Part key={x} d={`M${x - 11} 0 L${x - 7} -124 h14 L${x + 11} 0 Z ${arch(x - 4, -98, 8, 18)} ${box(x - 10, -124, 20, 5)} ${box(x - 6, -129, 12, 5)}`} />
      ))}
      <g fill="none">
        <path strokeWidth={3} d="M-200 -86 Q-170 -96 -138 -126 Q-92 -58 -46 -126 Q0 -58 46 -126 Q92 -58 138 -126 Q170 -96 200 -86" />
        <path strokeWidth={1.4} d={[-92, 0, 92].flatMap((mid) => [-32, -22, -11, 0, 11, 22, 32].map((dx) => `M${mid + dx} -66 V${-(92 + (dx / 46) ** 2 * 34)}`)).join(' ')} />
      </g>
      <Part d={`${box(-200, -60, 400, 7)}`} />
    </>
  ),
  // Al-Bara, among the ancient villages: the pyramid tomb, an arcade, the olives.
  idlib: (
    <>
      <Part d={`${box(-36, 0, 72, 74)} ${arch(-11, 0, 22, 52)}`} />
      <Part d={`${box(-41, -70, 82, 7)} M-40 -77 L0 -146 L40 -77 Z`} />
      <Part d={`${box(66, 0, 96, 84)} ${[72, 103, 134].map((x) => arch(x, 0, 22, 62)).join(' ')} ${[80, 111, 142].map((x) => box(x, -68, 7, 8)).join(' ')}`} />
      <Part d={`M66 -84 h42 v-10 h-14 v-8 h-14 v8 h-14 Z`} />
      <Olive x={-92} y={0} s={1.5} />
      <Olive x={-148} y={0} s={1.05} />
    </>
  ),
  // The Omari Mosque: its square minaret and the arcades of the courtyard.
  daraa: (
    <>
      <Part d={`${box(-140, 0, 280, 70)} ${[-126, -100, -74, -48].map((x) => arch(x, 0, 18, 52)).join(' ')} ${[34, 60, 86, 112].map((x) => arch(x, 0, 18, 52)).join(' ')}`} />
      <Part d={box(-144, -66, 288, 5)} />
      <Part d={`${box(-17, 0, 34, 118)} ${[-9, 2].map((x) => arch(x, -92, 7, 14)).join(' ')} ${box(-2, -76, 4, 10)}`} />
      <Part d={`${box(-22, -114, 44, 5)} ${box(-10, -119, 20, 15)} ${arch(-4, -119, 8, 12)}`} />
      <Part d={`${dome(-11, -134, 22, 11)} M-0.9 -144 h1.8 v-6 h-1.8 Z`} />
      <Part d={dome(76, -70, 46, 20)} />
    </>
  ),
  // Mount Hermon: its snow is laid over it below.
  quneitra: (
    <>
      <Part d="M-200 0 V-46 C-170 -52 -150 -70 -128 -84 C-108 -96 -96 -100 -74 -118 C-58 -132 -44 -142 -24 -146 C-6 -149 8 -138 24 -134 C46 -130 60 -112 84 -100 C112 -88 132 -66 160 -58 C176 -52 190 -50 200 -44 V0 Z" />
    </>
  ),
  // The temple at Qanawat: what still stands of its columns.
  sweida: (
    <>
      <Part d={box(-88, 0, 176, 34)} />
      <Part d={box(-96, 0, 192, 14)} />
      {[-75, -47, -19, 9].map((x) => <Part key={x} d={column(x, -34, 98, 9)} />)}
      <Part d={`${box(-84, -132, 104, 8)} ${box(-87, -140, 82, 4)}`} />
      <Part d={`${column(40, -34, 98, 9)} ${column(68, -34, 74, 9)}`} />
      <Part d="M116 0 h34 l-4 -12 h-26 Z M-150 0 l6 -16 h22 l4 16 Z" />
    </>
  ),
  // Maaloula: the houses climbing between its two cliffs.
  'rural-damascus': (
    <>
      <Part d="M-200 0 V-104 L-176 -122 L-150 -118 L-128 -136 L-98 -132 L-84 -142 L-62 -128 L-56 -96 L-46 -70 L-40 0 Z" />
      <Part d="M46 0 L52 -78 L62 -104 L66 -130 L90 -146 L112 -134 L138 -138 L160 -118 L184 -112 L200 -92 V0 Z" />
      {[[-46, 30, 44], [-20, 28, 58], [6, 28, 50], [28, 26, 66], [-36, 26, 72], [-10, 26, 86]].map(([x, w, h]) => (
        <Part key={x} d={`${box(x, 0, w, h)} ${box(x + 5, -h + 14, 5, 7)} ${box(x + w - 10, -h + 14, 5, 7)}`} />
      ))}
      <Part d={`${box(-6, -86, 18, 6)} ${dome(-6, -92, 18, 13)} M2 -104 h2 v-7 h-2 Z`} />
    </>
  ),
  // The Ain Diwar bridge: the one arch left standing by the Tigris.
  hasakah: (
    <>
      <Part d="M-96 0 V-62 h7 v-12 h9 v-10 h10 L-10 -138 H16 L68 -102 h12 v-14 h11 v26 h8 v24 h7 V0 H62 V-38 A58 66 0 0 0 -54 -38 V0 Z M-61 0 V-38 A65 73 0 0 1 69 -38 V0 h3 V-38 A68 76 0 0 0 -64 -38 V0 Z" />
      <Part d="M-176 0 V-34 h8 v-12 h12 v-8 h14 v14 h9 v18 h6 V0 Z M132 0 V-26 h9 v-14 h16 v9 h11 v12 h8 V0 Z" />
    </>
  ),
  // Jaber Castle on its rise above the lake.
  raqqa: (
    <>
      <Part d="M-184 0 C-150 -14 -134 -44 -112 -66 H112 C134 -44 150 -14 184 0 Z" />
      <Part d={box(-112, -62, 224, 24)} />
      {[-112, -76, -40, 34, 66, 94].map((x) => <Part key={x} d={`${battlements(x, -60, 18, 38, 3)} ${box(x + 7, -80, 4, 8)}`} />)}
      <Part d={`${box(-2, -80, 14, 54)} ${box(-5, -134, 20, 4)} ${box(0, -138, 10, 6)} ${arch(2, -112, 6, 11)}`} />
    </>
  ),
};

const SNOW = 'M-74 -118 C-58 -132 -44 -142 -24 -146 C-6 -149 8 -138 24 -134 C46 -130 60 -112 84 -100 L70 -98 L58 -106 L50 -92 L34 -108 L24 -90 L8 -112 L-6 -94 L-18 -110 L-34 -92 L-44 -110 L-60 -100 Z';

interface Props {
  governorate: string;
  ink: SceneInk;
}

/** What stands on the horizon behind the street: the landmark of a governorate. */
export default function Landmark({ governorate, ink }: Props) {
  return (
    <g fill={ink.far} stroke={ink.far} strokeWidth={0}>
      {LANDMARKS[governorate]}
      {governorate === 'quneitra' && <path d={SNOW} fill={ink.snow} transform="translate(0 3)" />}
    </g>
  );
}
