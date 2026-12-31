import { describe, expect, it } from 'vitest';
import { fanLayout, moveTo, slotAt } from './fan';

describe('abanico de la mano', () => {
  it('es simétrico y deja derecha una carta sola', () => {
    expect(fanLayout(1).cards).toEqual([{ offset: 0, angle: 0 }]);
    expect(fanLayout(4).cards.map((card) => card.angle)).toEqual([-9, -3, 3, 9]);
  });

  it('junta más las cartas cuando son muchas, sin pasar el ancho ni la apertura máximos', () => {
    for (const count of [4, 8, 12]) {
      const { overlap, cards } = fanLayout(count);
      expect(1 + (count - 1) * (1 - overlap)).toBeLessThanOrEqual(5.5 + 1e-9);
      expect(cards.at(-1)!.angle - cards[0]!.angle).toBeLessThanOrEqual(36 + 1e-9);
    }
    expect(fanLayout(12).overlap).toBeGreaterThan(fanLayout(4).overlap);
  });
});

describe('reordenar la mano', () => {
  it('encuentra el lugar bajo el puntero sin salirse de la mano', () => {
    expect([-500, -150, -50, 50, 150, 500].map((x) => slotAt(x, 4, 100))).toEqual([0, 0, 1, 2, 3, 3]);
  });

  it('mueve una carta dejando el resto en su orden', () => {
    expect(moveTo(['a', 'b', 'c', 'd'], 'a', 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveTo(['a', 'b', 'c', 'd'], 'd', 0)).toEqual(['d', 'a', 'b', 'c']);
  });
});
