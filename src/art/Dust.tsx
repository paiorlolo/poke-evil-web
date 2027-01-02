/** Lo que tarda en disiparse el polvo al colocar una loseta. */
export const DUST_MS = 1300;

/** Nubes de un hexágono: centro, radio, hacia dónde se abren y cuánto tardan en arrancar (ms). */
const PUFFS = [
  [0, 2, 10, 0, -9, 0],
  [-9, 7, 8, -10, -3, 40],
  [9, 6, 8, 10, -4, 80],
  [-6, -8, 7, -8, -10, 120],
  [8, -7, 7, 9, -9, 60],
  [1, 11, 6, 2, 3, 160],
] as const;

/** Polvareda sobre un hexágono excavado o derrumbado. */
export function Dust({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="dust" pointerEvents="none" aria-hidden="true">
      {PUFFS.map(([cx, cy, r, dx, dy, delay]) => (
        <circle
          key={`${cx},${cy}`}
          cx={cx}
          cy={cy}
          r={r}
          style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${delay}ms` } as React.CSSProperties}
        />
      ))}
    </g>
  );
}
