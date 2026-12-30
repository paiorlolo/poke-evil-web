/** Hexágono en coordenadas axiales. */
export interface Hex {
  q: number;
  r: number;
}

export function distance(a: Hex, b: Hex): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** Todos los hexágonos a `radius` pasos o menos del centro. */
export function disk(radius: number): Hex[] {
  const cells: Hex[] = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = -radius; r <= radius; r++) {
      if (distance({ q, r }, { q: 0, r: 0 }) <= radius) cells.push({ q, r });
    }
  }
  return cells;
}

/** Centro en píxeles de un hexágono con vértice hacia arriba. */
export function toPixel({ q, r }: Hex, size: number): { x: number; y: number } {
  return { x: size * Math.sqrt(3) * (q + r / 2), y: size * 1.5 * r };
}
