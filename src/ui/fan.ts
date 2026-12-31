/** Grados máximos entre una carta y la siguiente, y apertura total máxima del abanico. */
const MAX_STEP = 6;
const MAX_SPREAD = 36;
/** Fracción mínima de carta que tapa la vecina, y ancho máximo de la mano en cartas. */
const MIN_OVERLAP = 0.3;
const MAX_WIDTH = 5.5;

export interface Fan {
  /** Fracción del ancho de la carta que se monta sobre la anterior. */
  overlap: number;
  /** Por carta: distancia al centro (en cartas) y giro en grados. */
  cards: { offset: number; angle: number }[];
}

/** Abanico para una mano de `count` cartas: cuantas más, más juntas y con menos giro entre sí. */
export function fanLayout(count: number): Fan {
  const gaps = Math.max(1, count - 1);
  const step = Math.min(MAX_STEP, MAX_SPREAD / gaps);
  return {
    overlap: Math.max(MIN_OVERLAP, 1 - (MAX_WIDTH - 1) / gaps),
    cards: Array.from({ length: count }, (_, i) => {
      const offset = i - (count - 1) / 2;
      return { offset, angle: offset * step };
    }),
  };
}

/** Lugar de la mano más cercano a `x`, medido en píxeles desde su centro. */
export function slotAt(x: number, count: number, spacing: number): number {
  return Math.min(count - 1, Math.max(0, Math.round(x / spacing + (count - 1) / 2)));
}

/** Copia de `items` con el elemento `item` puesto en el lugar `to`. */
export function moveTo<T>(items: readonly T[], item: T, to: number): T[] {
  const rest = items.filter((other) => other !== item);
  rest.splice(to, 0, item);
  return rest;
}
