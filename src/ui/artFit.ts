import fits from './artFit.json';

/**
 * Dónde va la ilustración de `dex` en el hexágono centrado en (`cx`, `cy`) y de ancho `width`. Cada una tiene su
 * encuadre (`scripts/fit-art.py`): las que llenan su imagen se achican para que el hexágono no se las coma.
 */
export function artBox(dex: number, cx: number, cy: number, width: number) {
  const [side, u, v] = (fits as Record<string, number[]>)[dex] ?? [1, 0.5, 0.5];
  const size = side! * width;
  return { x: cx - u! * size, y: cy - v! * size, w: size, h: size };
}
