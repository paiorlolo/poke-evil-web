/** Lo que dura cada mitad del teletransporte: desmaterializarse y volver a materializarse. */
export const WARP_MS = 700;

/** Motas de luz: dónde salen, respecto del centro del hexágono, y cuánto tardan en arrancar (ms). */
const MOTES = [
  [-11, 6, 0],
  [8, 9, 60],
  [-4, -2, 120],
  [12, -6, 40],
  [-13, -10, 180],
  [2, 12, 220],
  [5, -14, 150],
  [-7, 13, 90],
] as const;

/** Columna de luz, anillo y motas donde un escuadrón se desvanece (`out`) o aparece (`in`). */
export function Warp({ x, y, phase, color }: { x: number; y: number; phase: 'out' | 'in'; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none" aria-hidden="true">
      <g className={`warp-fx ${phase}`} style={{ color }}>
        <ellipse className="warp-beam" rx={11} ry={24} cy={-6} />
        <ellipse className="warp-ring" rx={17} ry={8} cy={9} />
        {MOTES.map(([dx, dy, delay]) => (
          <circle key={`${dx},${dy}`} className="warp-mote" cx={dx} cy={dy} r={1.8} style={{ animationDelay: `${delay}ms` }} />
        ))}
      </g>
    </g>
  );
}
