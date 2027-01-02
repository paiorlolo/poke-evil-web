import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP, THREE_PLAYER_MAP, TWO_PLAYER_MAP, key, mapFor, portalNumbers, type GameMap } from './board';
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

  it('es un rectángulo con cinco portales de aparición y una fogata por jugador', () => {
    expect(new Set(map.cells.map(key)).size).toBe(map.cols * map.rows);
    expect(map.portals.size).toBe(5);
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

describe('numeración de los portales', () => {
  // En columna y fila, del 1 al 4.
  const at = (map: GameMap) =>
    [...portalNumbers(map)].sort((a, b) => a[1] - b[1]).map(([id]) => {
      const { q, r } = hex(id);
      return [q + Math.floor(r / 2), r];
    });

  it('empieza por el más cercano al jugador 1 y sigue en sentido horario, sin el central', () => {
    expect(at(FOUR_PLAYER_MAP)).toEqual([[6, 15], [12, 6], [18, 11], [13, 20]]);
    for (const [, map] of MAPS) expect([...portalNumbers(map).values()].sort()).toEqual([1, 2, 3, 4]);
  });

  it('con dos igual de cerca elige el primero en sentido horario', () => {
    expect(at(TWO_PLAYER_MAP)[0]).toEqual([9, 4]);
  });
});
