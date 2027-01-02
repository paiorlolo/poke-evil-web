import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP, key } from './board';
import { distance } from './hex';
import { canTeleport, TELEPORT_RANGE, teleportTargets, walkable } from './move';
import { createPlayers } from './players';
import { initialSquads, trainerSpot, type PlacedSquad } from './summon';
import { TEST_CARDS } from './testCards';

const map = FOUR_PLAYER_MAP;
const hex = (id: string) => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};
const start = () =>
  initialSquads(createPlayers([{ character: 'koga', color: 'rojo' }, { character: 'brock', color: 'azul' }]), map);
const big = Object.values(TEST_CARDS).flat().find((card) => card.size === 'grande')!;

describe('teletransporte de Koga', () => {
  it('solo lo puede hacer el escuadrón donde está Koga', () => {
    const placed = start();
    expect(canTeleport(placed.get(trainerSpot('p1', placed))!)).toBe(true);
    expect(canTeleport(placed.get(trainerSpot('p3', placed))!)).toBe(false);
  });

  it('llega a cualquier espacio excavado y vacío hasta 5 de distancia, y a su huevo', () => {
    const placed = start();
    const home = trainerSpot('p1', placed);
    const { create, join } = teleportTargets(home, placed, map);
    expect(join).toEqual([]);
    const expected = map.cells.map(key).filter((id) => {
      const away = distance(hex(id), hex(home));
      return away > 0 && away <= TELEPORT_RANGE && (walkable(id, map) || map.camps.get(id) === 'p1');
    });
    expect(create).toEqual(expected);
  });

  it('suma los escuadrones propios donde quepa, nunca los ajenos', () => {
    const placed = start();
    const home = trainerSpot('p1', placed);
    const [own, full, rival] = teleportTargets(home, placed, map).create as [string, string, string];
    const squad = (owner: 'p1' | 'p3', members: PlacedSquad['members']): PlacedSquad => ({ owner, squad: '1', members });
    placed.set(own, squad('p1', [])).set(full, squad('p1', [big])).set(rival, squad('p3', []));
    const { create, join } = teleportTargets(home, placed, map);
    expect(join).toEqual([own]);
    for (const id of [own, full, rival]) expect(create).not.toContain(id);
  });
});
