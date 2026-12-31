/** Ancho de carta (5:7) más grande con el que `count` cartas entran en un área, eligiendo cuántas columnas. */
export function fitCards(count: number, width: number, height: number, gap: number): number {
  let best = 0;
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const byWidth = (width - gap * (columns - 1)) / columns;
    const byHeight = ((height - gap * (rows - 1)) / rows) * (5 / 7);
    best = Math.max(best, Math.min(byWidth, byHeight));
  }
  return Math.floor(best);
}
