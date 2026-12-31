import { useState, type ReactNode } from 'react';
import type { Deck, Size, Stat } from '../domain/cards';

/** Iconos y sprites son de terceros y viven fuera de git: solo se piden en desarrollo. */
const LOCAL_ART = import.meta.env.DEV;
const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

/** Marco de las cartas que no son de un mazo: starters y personajes. */
export const INK = '#262626';

export const DECK_COLOR: Record<Deck, string> = {
  pokeball: '#e30613',
  superball: '#1b75bc',
  ultraball: '#e8ac00',
  masterball: '#7b2d90',
};

/** Sigla y color de cada atributo. */
export const STATS: readonly { id: Stat; label: readonly string[]; color: string }[] = [
  { id: 'atq', label: ['ATQ'], color: '#e30613' },
  { id: 'vit', label: ['VIT'], color: '#ea5b0c' },
  { id: 'defEsp', label: ['DEF', 'ESP'], color: '#f39200' },
  { id: 'vel', label: ['VEL'], color: '#009640' },
  { id: 'def', label: ['DEF'], color: '#1b75bc' },
  { id: 'atqEsp', label: ['ATQ', 'ESP'], color: '#7b2d90' },
];

/** Alto de cada silueta en su viñeta: proporcional al tamaño que representa. */
export const SILHOUETTE_HEIGHT: Record<Size, number> = { infimo: 26, chico: 38, mediano: 52, grande: 66 };

/** Hexágono de punta arriba con los vértices redondeados. */
export function roundedPolygon(points: readonly (readonly [number, number])[], radius: number): string {
  const corners = points.map(([x, y], i) => {
    const toward = ([px, py]: readonly [number, number]) => {
      const t = radius / Math.hypot(px - x, py - y);
      return `${x + (px - x) * t} ${y + (py - y) * t}`;
    };
    const prev = points[(i + points.length - 1) % points.length]!;
    const next = points[(i + 1) % points.length]!;
    return `${i === 0 ? 'M' : 'L'} ${toward(prev)} Q ${x} ${y} ${toward(next)}`;
  });
  return `${corners.join(' ')} Z`;
}

/** Imagen local con texto de reemplazo cuando no está disponible. */
export function Art(props: { path: string; fallback: string; x: number; y: number; w: number; h: number; color?: string; bottom?: boolean }) {
  const [missing, setMissing] = useState(false);
  const { path, fallback, x, y, w, h, color = '#fff', bottom = false } = props;
  if (!LOCAL_ART || missing) {
    return (
      <text x={x + w / 2} y={y + h / 2} fill={color} fontSize={Math.min(h * 0.4, w * 0.3)} textAnchor="middle">
        {fallback}
      </text>
    );
  }
  return (
    <image
      href={asset(path)}
      x={x}
      y={y}
      width={w}
      height={h}
      preserveAspectRatio={bottom ? 'xMidYMax meet' : 'xMidYMid meet'}
      onError={() => setMissing(true)}
    />
  );
}

export const icon = (name: string) => `card-icons/${name}.png`;

/** Las siglas de atributos van en su color dentro del texto de la habilidad. */
export function withStats(text: string): ReactNode[] {
  return text.split(/(ATQ ESP|DEF ESP|ATQ|VIT|DEF|VEL)/).map((part, i) => {
    const stat = STATS.find((s) => s.label.join(' ') === part);
    return stat ? (
      <b key={i} style={{ color: stat.color }}>
        {part}
      </b>
    ) : (
      part
    );
  });
}
