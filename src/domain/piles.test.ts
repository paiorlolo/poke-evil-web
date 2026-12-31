import { describe, expect, it } from 'vitest';
import { SAMPLE_DISCARDS, SAMPLE_HAND } from './cards';
import { draw, shuffle } from './piles';
import { TEST_CARDS } from './testCards';

describe('mazos', () => {
  it('roba la carta de arriba y no roba de una pila vacía', () => {
    expect(draw([1, 2, 3])).toEqual({ card: 3, rest: [1, 2] });
    expect(draw([])).toBeNull();
  });

  it('mezcla sin perder cartas', () => {
    expect(shuffle([1, 2, 3, 4], () => 0).sort()).toEqual([1, 2, 3, 4]);
  });

  it('tiene 20 cartas de prueba por mazo, sin nombres repetidos en el juego', () => {
    const decks = Object.entries(TEST_CARDS);
    for (const [deck, cards] of decks) {
      expect(cards).toHaveLength(20);
      expect(cards.every((card) => card.deck === deck)).toBe(true);
    }
    const names = [...decks.flatMap(([, cards]) => cards), ...SAMPLE_HAND, ...Object.values(SAMPLE_DISCARDS)].map(
      (card) => card.name,
    );
    expect(new Set(names).size).toBe(names.length);
  });
});
