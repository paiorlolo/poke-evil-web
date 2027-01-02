import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP as map } from './board';
import { combine } from './combine';
import { eggCard } from './egg';
import { canEnter, movementOf, moveSquad, teleportTargets } from './move';
import { fits } from './squads';
import { emptySpots, initialSquads, type PlacedSquad } from './summon';
import { neighbors } from './hex';

const home = [...map.camps].find(([, player]) => player === 'p1')![0];
const beside = (() => {
  const [q, r] = home.split(',').map(Number) as [number, number];
  return neighbors({ q, r })
    .map((hex) => `${hex.q},${hex.r}`)
    .find((id) => map.tunnels.has(id) && !map.camps.has(id))!;
})();
const squad = (owner: 'p1' | 'p2'): PlacedSquad => ({ owner, squad: '1', members: [{ ...eggCard('rojo'), name: 'Otro', movement: 3 }] });

describe('Huevo Pokémon', () => {
  it('un escuadrón puede pararse sobre su huevo, uno ajeno no', () => {
    expect(canEnter(beside, home, new Map([[beside, squad('p1')]]), map)).toBe(true);
    expect(canEnter(beside, home, new Map([[beside, squad('p2')]]), map)).toBe(false);
    expect(teleportTargets(beside, new Map([[beside, squad('p1')]]), map).create).toContain(home);
  });

  it('suma 5 en todo sin frenar ni ocupar lugar, y nunca se va con el escuadrón', () => {
    const together = combine([...squad('p1').members, eggCard('rojo')]);
    expect(together.movement).toBe(3);
    expect(together.stats.atq).toBe(10);
    expect(fits(['grande'], eggCard('rojo').size)).toBe(true);
    const left = moveSquad(home, beside, new Map([[home, squad('p1')]])).placed.get(beside)!;
    expect(left.members.map((member) => member.name)).toEqual(['Otro']);
    expect(movementOf(left)).toBe(3);
  });

  it('se puede invocar sobre el propio huevo si está junto al personaje', () => {
    const placed = initialSquads(undefined, map);
    const spots = emptySpots('p1', placed, map);
    expect(spots).toContain(home);
    expect(spots.filter((id) => map.camps.has(id))).toEqual([home]);
  });
});
