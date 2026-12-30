import { describe, expect, it } from 'vitest';
import { CAMPS, CELLS, COLS, CREATURES, INITIAL_CREATURES, INITIAL_TUNNELS, LAKES, ROWS, TRAINERS, key } from './board';
import { distance, fromOffset, line } from './hex';

describe('tablero', () => {
  it('es un rectángulo sin hexágonos repetidos', () => {
    expect(new Set(CELLS.map(key)).size).toBe(COLS * ROWS);
  });

  it('une dos hexágonos con pasos contiguos', () => {
    const path = line(fromOffset(10, 6), fromOffset(3, 3));
    path.slice(1).forEach((step, i) => expect(distance(path[i]!, step)).toBe(1));
    expect(path.at(-1)).toEqual(fromOffset(3, 3));
  });

  it('tiene tres lagos fuera del camino', () => {
    expect(LAKES.size).toBe(3);
    for (const id of LAKES) expect(INITIAL_TUNNELS.has(id)).toBe(false);
  });

  it('ubica a cada personaje en un hexágono libre junto a su campamento', () => {
    const cell = (id: string) => CELLS.find((c) => key(c) === id)!;
    for (const [id, player] of TRAINERS) {
      const camp = [...CAMPS].find(([, owner]) => owner === player)![0];
      expect(distance(cell(id), cell(camp))).toBe(1);
      expect(INITIAL_TUNNELS.has(id)).toBe(true);
      expect(INITIAL_CREATURES.has(id)).toBe(false);
    }
  });

  it('pone cada criatura en un túnel distinto', () => {
    expect(INITIAL_CREATURES.size).toBeLessThanOrEqual(CREATURES);
    for (const id of CAMPS.keys()) {
      expect(INITIAL_TUNNELS.has(id)).toBe(true);
      expect(INITIAL_CREATURES.has(id)).toBe(false);
    }
    for (const id of INITIAL_CREATURES.keys()) expect(INITIAL_TUNNELS.has(id)).toBe(true);
  });
});
