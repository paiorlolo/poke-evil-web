import { describe, expect, it } from 'vitest';
import { fitCards } from './fitCards';

describe('cartas sin scroll', () => {
  it('usa todo el alto con una sola fila cuando hay ancho', () => {
    expect(fitCards(3, 1000, 420, 10)).toBe(300);
  });

  it('parte en filas cuando así las cartas quedan más grandes, sin salirse del área', () => {
    const width = fitCards(8, 600, 500, 10);
    expect(width).toBeGreaterThan(fitCards(1, 600 / 8, 500, 10));
    const columns = Math.floor((600 + 10) / (width + 10));
    const rows = Math.ceil(8 / columns);
    expect(rows * ((width * 7) / 5) + (rows - 1) * 10).toBeLessThanOrEqual(500);
  });
});
