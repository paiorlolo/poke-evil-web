import { describe, expect, it } from 'vitest';
import { SAMPLE_HAND } from './cards';

describe('cartas de ejemplo', () => {
  it('muestra los cuatro mazos y los cuatro tamaños', () => {
    expect(new Set(SAMPLE_HAND.map((card) => card.deck)).size).toBe(4);
    expect(new Set(SAMPLE_HAND.map((card) => card.size)).size).toBe(4);
  });
});
