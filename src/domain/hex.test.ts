import { describe, expect, it } from 'vitest';
import { disk, distance } from './hex';

describe('hex', () => {
  it('mide distancias en la grilla axial', () => {
    expect(distance({ q: 0, r: 0 }, { q: 0, r: 0 })).toBe(0);
    expect(distance({ q: 0, r: 0 }, { q: 1, r: -1 })).toBe(1);
    expect(distance({ q: -2, r: 0 }, { q: 1, r: 1 })).toBe(4);
  });

  it('genera un tablero hexagonal', () => {
    expect(disk(1)).toHaveLength(7);
    expect(disk(3)).toHaveLength(37);
  });
});
