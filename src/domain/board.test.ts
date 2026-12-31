import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP, THREE_PLAYER_MAP, TWO_PLAYER_MAP, key, mapFor, type GameMap } from './board';
import { neighbors } from './hex';
import { walkable } from './move';

const hex = (id: string) => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};

const MAPS: [number, GameMap, string[]][] = [
  [2, TWO_PLAYER_MAP, ['p1', 'p3']],
  [3, THREE_PLAYER_MAP, ['p1', 'p2', 'p3']],
  [4, FOUR_PLAYER_MAP, ['p1', 'p2', 'p3', 'p4']],
];

describe.each(MAPS)('mapa de %i jugadores', (count, map, seats) => {
  it('es el que usa esa cantidad de jugadores', () => {
    expect(mapFor(count)).toBe(map);
  });

  it('es un rectángulo con cinco lagos y una fogata por jugador', () => {
    expect(new Set(map.cells.map(key)).size).toBe(map.cols * map.rows);
    expect(map.lakes.size).toBe(5);
    expect([...map.camps.values()].sort()).toEqual(seats);
  });

  it('pone a cada personaje en un túnel junto a su fogata', () => {
    expect([...map.trainers.values()].sort()).toEqual(seats);
    for (const [spot, player] of map.trainers) {
      expect(walkable(spot, map)).toBe(true);
      expect(neighbors(hex(spot)).some((next) => map.camps.get(key(next)) === player)).toBe(true);
    }
  });

  it('conecta a todos los personajes por los túneles', () => {
    const seen = new Set([[...map.trainers.keys()][0]!]);
    for (const id of seen) for (const next of neighbors(hex(id)).map(key)) if (walkable(next, map)) seen.add(next);
    for (const spot of map.trainers.keys()) expect(seen.has(spot)).toBe(true);
  });
});
