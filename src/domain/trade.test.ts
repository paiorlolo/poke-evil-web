import { describe, expect, it } from 'vitest';
import { SAMPLE_HAND } from './cards';
import { tradeBall } from './trade';

const [corsola, , , mew] = SAMPLE_HAND;

describe('intercambio de cartas por recursos', () => {
  it('da la ball del mazo de la carta, se suelte donde se suelte', () => {
    expect([0, 0.5, 1].map((y) => tradeBall(corsola!, y))).toEqual(['pokeball', 'pokeball', 'pokeball']);
  });

  it('con Masterball da la ball de la sección donde se suelta', () => {
    expect([-0.1, 0.2, 0.5, 0.8, 1].map((y) => tradeBall(mew!, y))).toEqual([
      'pokeball',
      'pokeball',
      'superball',
      'ultraball',
      'ultraball',
    ]);
  });
});
