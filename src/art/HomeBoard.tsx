import { useState } from 'react';
import { CELLS, COLS, INITIAL_CREATURES, INITIAL_TUNNELS, ROWS, key } from '../domain/board';
import { toPixel } from '../domain/hex';
import { Token } from './Token';

const SIZE = 20;
const WIDTH = Math.sqrt(3) * SIZE * (COLS + 0.5);
const HEIGHT = SIZE * (1.5 * ROWS + 0.5);
const VIEW_BOX = `${(-Math.sqrt(3) * SIZE) / 2} ${-SIZE} ${WIDTH} ${HEIGHT}`;

/** Vértices de un hexágono con la punta hacia arriba. */
function corners(cx: number, cy: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return `${cx + (SIZE - 0.5) * Math.cos(angle)},${cy + (SIZE - 0.5) * Math.sin(angle)}`;
  }).join(' ');
}

/** Muestra de la portada: cada hexágono alterna entre roca y túnel. */
export function HomeBoard() {
  const [tunnels, setTunnels] = useState(() => new Set(INITIAL_TUNNELS));

  const toggle = (id: string) =>
    setTunnels((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <svg className="board" viewBox={VIEW_BOX} aria-label="Tablero de muestra">
      {CELLS.map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const open = tunnels.has(id);
        return (
          <polygon
            key={id}
            points={corners(x, y)}
            className={open ? 'cell tunnel' : 'cell earth'}
            role="button"
            tabIndex={0}
            aria-label={`Hexágono ${id}: ${open ? 'túnel' : 'roca'}`}
            onClick={() => toggle(id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle(id);
              }
            }}
          />
        );
      })}
      {/* Encima de todos los hexágonos para que ningún vecino tape a una criatura grande. */}
      {CELLS.map((cell) => {
        const id = key(cell);
        const dex = INITIAL_CREATURES.get(id);
        if (dex === undefined || !tunnels.has(id)) return null;
        const { x, y } = toPixel(cell, SIZE);
        return <Token key={id} x={x} y={y} dex={dex} />;
      })}
    </svg>
  );
}
