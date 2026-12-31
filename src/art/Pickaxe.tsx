import { useState } from 'react';

const SIDE = 17;

/** Pico sobre un escuadrón que está excavando o derrumbando: golpea de un ángulo a otro, sin ease. */
export function Pickaxe({ x, y }: { x: number; y: number }) {
  const [missing, setMissing] = useState(false);

  return (
    <g className="pickaxe" transform={`translate(${x} ${y - 15})`}>
      <g className="swing">
        {/* El icono está fuera de git: sin él va el emoji. */}
        {!import.meta.env.DEV || missing ? (
          <text textAnchor="middle" dominantBaseline="central" fontSize={SIDE * 0.8}>
            ⛏
          </text>
        ) : (
          <image
            href={`${import.meta.env.BASE_URL}card-icons/pickaxe.png`}
            x={-SIDE / 2}
            y={-SIDE / 2}
            width={SIDE}
            height={SIDE}
            onError={() => setMissing(true)}
          />
        )}
      </g>
    </g>
  );
}
