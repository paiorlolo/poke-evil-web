import { useState } from 'react';
import { disk, toPixel, type Hex } from '../domain/hex';

const SIZE = 34;
const CELLS = disk(3);
const key = ({ q, r }: Hex) => `${q},${r}`;
const INITIAL_TUNNELS = ['-3,1', '-2,1', '-1,0', '0,0', '1,0', '1,-1', '2,-2', '0,1', '0,2'];

function corners(cx: number, cy: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return `${cx + (SIZE - 2) * Math.cos(angle)},${cy + (SIZE - 2) * Math.sin(angle)}`;
  }).join(' ');
}

/** Muestra de la portada: cada hexágono alterna entre tierra y túnel. */
export function HomeBoard() {
  const [tunnels, setTunnels] = useState(() => new Set(INITIAL_TUNNELS));

  const toggle = (id: string) =>
    setTunnels((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <svg className="board" viewBox="-220 -190 440 380" aria-label="Tablero de muestra">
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
            aria-label={`Hexágono ${id}: ${open ? 'túnel' : 'tierra'}`}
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
    </svg>
  );
}
