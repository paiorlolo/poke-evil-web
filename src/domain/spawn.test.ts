import { describe, expect, it } from 'vitest';
import type { GameMap } from './board';
import { key } from './board';
import { deal } from './deal';
import { reachable } from './move';
import { pickUp, spawn } from './spawn';
import type { PlacedSquad } from './summon';

/** Un dado cargado: devuelve las caras pedidas, en orden. */
const dice = (...faces: number[]) => () => (faces.shift()! - 1) / 4;

describe('tirada de aparición', () => {
  const { decks } = deal([{ id: 'p1' }]);

  it('del 1 al 3 deja esa ball, en la cantidad del segundo dado', () => {
    const { loot, neutrals } = spawn(['a', 'b', 'c'], decks, dice(1, 4, 2, 1, 3, 2));
    expect([...loot.values()]).toEqual([
      { balls: { pokeball: 4, superball: 0, ultraball: 0 }, cards: [] },
      { balls: { pokeball: 0, superball: 1, ultraball: 0 }, cards: [] },
      { balls: { pokeball: 0, superball: 0, ultraball: 2 }, cards: [] },
    ]);
    expect(neutrals.size).toBe(0);
  });

  it('con 4 roba del mazo que dice el segundo dado y pone un neutral', () => {
    const result = spawn(['a'], decks, dice(4, 4));
    expect(result.neutrals.get('a')).toMatchObject({ owner: 'neutral', members: [decks.masterball.at(-1)] });
    expect(result.decks.masterball).toHaveLength(decks.masterball.length - 1);
    expect(result.loot.size).toBe(0);
  });

  it('el escuadrón se lleva las balls por las que pasa', () => {
    const placed = new Map<string, PlacedSquad>([['c', { owner: 'p1', squad: '1', members: [] }]]);
    const loot = new Map([
      ['b', { balls: { pokeball: 0, superball: 3, ultraball: 0 }, cards: [] }],
      ['z', { balls: { pokeball: 1, superball: 0, ultraball: 0 }, cards: [] }],
    ]);
    const result = pickUp(['a', 'b', 'c'], 'c', placed, loot);
    expect(result.placed.get('c')!.balls).toEqual({ pokeball: 0, superball: 3, ultraball: 0 });
    expect([...result.left.keys()]).toEqual(['z']);
  });

  it('un neutral en un portal no se atraviesa y frena al que pasa al lado', () => {
    const hex = (q: number) => key({ q, r: 0 });
    const line = [0, 1, 2, 3].map((q) => ({ q, r: 0 }));
    const map: GameMap = {
      cols: 4,
      rows: 1,
      cells: line,
      tunnels: new Set(line.map(key)),
      bedrock: new Set(),
      portals: new Set([hex(2)]),
      camps: new Map(),
      trainers: new Map(),
    };
    const placed = new Map<string, PlacedSquad>([
      [hex(0), { owner: 'p1', squad: 'E', members: [], trainers: ['brock'] }],
      ...spawn([hex(2)], decks, dice(4, 1)).neutrals,
    ]);
    expect([...reachable(hex(0), placed, map).keys()]).toEqual([hex(0), hex(1)]);
  });
});
