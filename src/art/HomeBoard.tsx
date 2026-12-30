import { useState } from 'react';
import { CELLS, COLS, INITIAL_CREATURES, INITIAL_TUNNELS, LAKES, ROWS, key } from '../domain/board';
import { toPixel } from '../domain/hex';
import { Token } from './Token';

const SIZE = 20;
const WIDTH = Math.sqrt(3) * SIZE * (COLS + 0.5);
const HEIGHT = SIZE * (1.5 * ROWS + 0.5);
/** Cada tile es un cuadrado de 840px cuyo hexágono mide 628px de ancho. */
const TILE_SIDE = (Math.sqrt(3) * SIZE * 840) / 628;
const TILE_VARIANTS = 10;
const VIEW_BOX = `${(-Math.sqrt(3) * SIZE) / 2} ${-SIZE} ${WIDTH} ${HEIGHT}`;

/** Vértices de un hexágono con la punta hacia arriba. */
function corners(cx: number, cy: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return `${cx + (SIZE - 0.5) * Math.cos(angle)},${cy + (SIZE - 0.5) * Math.sin(angle)}`;
  }).join(' ');
}

const randomVariant = () => Math.floor(Math.random() * TILE_VARIANTS);

/** Muestra de la portada: cada hexágono alterna entre montaña (no transitable) y pradera. */
export function HomeBoard() {
  const [tunnels, setTunnels] = useState(() => new Set(INITIAL_TUNNELS));
  // Se sortea una vez por visita, así cada hexágono conserva su dibujo al cambiar y volver.
  const [variants] = useState(
    () => new Map(CELLS.map((cell) => [key(cell), { blocked: randomVariant(), path: randomVariant() }])),
  );

  const toggle = (id: string) =>
    setTunnels((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <svg className="board" viewBox={VIEW_BOX} aria-label="Tablero de muestra">
      <defs>
        {/* Contorno de las criaturas: agranda la silueta, la pinta de blanco y pone el sprite encima. */}
        <filter id="sprite-outline" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1" result="grown" />
          <feFlood floodColor="#fff" />
          <feComposite in2="grown" operator="in" result="outline" />
          <feMerge>
            <feMergeNode in="outline" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="lake-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {CELLS.map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const terrain = tunnels.has(id) ? 'path' : 'blocked';
        const file = LAKES.has(id) ? 'lake' : `${terrain}/${variants.get(id)![terrain]}`;
        return (
          <image
            key={id}
            className="tile"
            href={`${import.meta.env.BASE_URL}tiles/${file}.png`}
            x={x - TILE_SIDE / 2}
            y={y - TILE_SIDE / 2}
            width={TILE_SIDE}
            height={TILE_SIDE}
          />
        );
      })}
      {CELLS.map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const open = tunnels.has(id);
        if (LAKES.has(id)) return null;
        return (
          <polygon
            key={id}
            points={corners(x, y)}
            className="cell"
            role="button"
            tabIndex={0}
            aria-label={`Hexágono ${id}: ${open ? 'camino' : 'montaña'}`}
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
      {CELLS.filter((cell) => LAKES.has(key(cell))).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        return (
          <g key={key(cell)} className="lake-glow" role="img" aria-label={`Hexágono ${key(cell)}: lago`}>
            <polygon points={corners(x, y)} className="halo" filter="url(#lake-blur)" />
            <polygon points={corners(x, y)} className="rim" />
          </g>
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
