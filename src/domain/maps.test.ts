import { describe, expect, it } from 'vitest';
import { THREE_PLAYER_MAP, key } from './board';
import { neighbors } from './hex';
import { availableTasks } from './move';
import type { PlacedSquad } from './summon';
import { TEST_CARDS } from './testCards';

const map = THREE_PLAYER_MAP;
const hex = (id: string) => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};

describe('terreno', () => {
  it('no deja excavar junto a la roca indestructible si no hay otra montaña', () => {
    const digger = Object.values(TEST_CARDS).flat().find((card) => card.dig)!;
    const squadAt = (id: string): Map<string, PlacedSquad> =>
      new Map([[id, { owner: 'p1', squad: '1', members: [digger] }]]);
    const board = new Set(map.cells.map(key));
    // Un túnel cuya única montaña vecina es la indestructible.
    const walled = [...map.tunnels].find((id) => {
      const around = neighbors(hex(id)).map(key).filter((next) => board.has(next) && !map.tunnels.has(next));
      return around.length > 0 && around.every((next) => map.bedrock.has(next));
    })!;
    expect(walled).toBeDefined();
    expect(availableTasks(walled, squadAt(walled), map)).toEqual(['derrumbar']);
  });
});
