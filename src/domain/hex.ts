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

/** Hexágono en la columna y fila de un tablero rectangular (filas impares corridas a la derecha). */
export function fromOffset(col: number, row: number): Hex {
  return { q: col - Math.floor(row / 2), r: row };
}

/** Camino recto de hexágonos contiguos entre `a` y `b`, ambos incluidos. */
export function line(a: Hex, b: Hex): Hex[] {
  const steps = distance(a, b);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = steps === 0 ? 0 : i / steps;
    // El corrimiento mínimo desempata los puntos que caen justo entre dos hexágonos.
    return round(a.q + (b.q - a.q) * t + 1e-6, a.r + (b.r - a.r) * t + 2e-6);
  });
}

function round(q: number, r: number): Hex {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  const rs = Math.round(s);
  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return { q: rq + 0, r: rr + 0 };
}
