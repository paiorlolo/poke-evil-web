/** Efectos de las habilidades sobre el tablero. Son solo visuales: la regla ya se aplicó. */
export const FX_MS = 1300;

export type FxKind = 'onix' | 'salazzle' | 'mrmime' | 'darkrai' | 'confusion';

interface Point {
  x: number;
  y: number;
}

const star = (r: number) => `M 0 ${-r} L ${r / 4} ${-r / 4} L ${r} 0 L ${r / 4} ${r / 4} L 0 ${r} L ${-r / 4} ${r / 4} L ${-r} 0 L ${-r / 4} ${-r / 4} Z`;

/** Puntos repartidos en círculo. */
const ring = (count: number, radius: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });

export function AbilityFx({ kind, at, via, to }: { kind: FxKind; at: Point; via?: Point; to?: Point }) {
  return (
    <g className={`ability-fx ${kind}`} aria-hidden="true">
      {kind === 'onix' && via && to && (
        <>
          {/* El coletazo sale de Onix, engancha al Pokémon y lo trae. */}
          {[via, to].map((end, i) => (
            <path
              key={i}
              className={`lash lash-${i}`}
              pathLength={1}
              d={`M ${at.x} ${at.y} Q ${(at.x + end.x) / 2} ${Math.min(at.y, end.y) - 28} ${end.x} ${end.y}`}
            />
          ))}
          <circle className="impact" cx={to.x} cy={to.y} r={16} />
        </>
      )}
      {kind !== 'onix' && (
        <g transform={`translate(${at.x} ${at.y})`}>
          {kind === 'salazzle' && [0, 0.18, 0.36].map((delay) => <ellipse key={delay} className="sink" rx={18} ry={9} cy={8} style={{ animationDelay: `${delay}s` }} />)}
          {kind === 'mrmime' &&
            ring(8, 20).map((point, i) => (
              <g key={i} transform={`translate(${point.x} ${point.y})`}>
                <path className="sparkle" d={star(5)} style={{ animationDelay: `${i * 0.07}s` }} />
              </g>
            ))}
          {kind === 'darkrai' && [0, 0.25].map((delay) => <circle key={delay} className="dread" r={34} style={{ animationDelay: `${delay}s` }} />)}
          {kind === 'confusion' && (
            <g transform="translate(0 -18)">
              <g className="dizzy">
                {ring(3, 11).map((point, i) => (
                  <g key={i} transform={`translate(${point.x} ${point.y * 0.45})`}>
                    <path className="sparkle-steady" d={star(4)} />
                  </g>
                ))}
              </g>
              <text className="dizzy-mark" y={-6}>
                ?
              </text>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
