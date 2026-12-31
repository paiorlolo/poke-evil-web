import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP } from './board';
import { SAMPLE_HAND, type Size } from './cards';
import { distance } from './hex';
import type { PlayerId } from './players';
import { emptySpots, initialSquads, pay, summonProblem, summonTargets, trainerSpot, type PlacedSquad } from './summon';

const { tunnels: INITIAL_TUNNELS, trainers: TRAINERS } = FOUR_PLAYER_MAP;
const resources = { pokeball: 1, superball: 2, ultraball: 1 };
const hex = (id: string) => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};
const trainer = hex([...TRAINERS].find(([, owner]) => owner === 'p1')![0]);

const home = trainerSpot('p1', initialSquads());

describe('invocación', () => {
  const spots = emptySpots('p1', initialSquads());
  const [corsola, abra, onix] = SAMPLE_HAND;
  const placed = (size: Size, owner: PlayerId = 'p1') =>
    new Map<string, PlacedSquad>([...initialSquads(), [spots[0]!, { owner, squad: '3', members: [{ ...abra!, size }] }]]);

  it('solo ofrece túneles vacíos pegados al personaje', () => {
    expect(spots.length).toBeGreaterThan(0);
    for (const id of spots) {
      expect(distance(hex(id), trainer)).toBe(1);
      expect(INITIAL_TUNNELS.has(id)).toBe(true);
    }
  });

  it('permite sumarse a un escuadrón propio solo si cabe', () => {
    expect(summonTargets(abra!, 'p1', placed('mediano'), '4')).toEqual({ create: spots.slice(1), join: [home, spots[0]] });
    expect(summonTargets(onix!, 'p1', placed('mediano'), '4').join).toEqual([home]);
    expect(summonTargets(abra!, 'p1', placed('mediano', 'p2'), '4').join).toEqual([home]);
  });

  it('sin escuadrón libre solo deja sumarse a uno existente', () => {
    expect(summonTargets(abra!, 'p1', placed('chico'), undefined)).toEqual({ create: [], join: [home, spots[0]] });
    const full = summonTargets(corsola!, 'p1', placed('chico'), undefined);
    expect(summonProblem(corsola!, resources, full, undefined)).toBe('No tenés un escuadrón libre');
  });

  it('el escuadrón E admite 2 chicos o 1 mediano, y cuantos ínfimos se quiera junto al personaje', () => {
    const e = (...sizes: Size[]) =>
      new Map<string, PlacedSquad>([...initialSquads(), 
        [home, { owner: 'p1', squad: 'E', members: sizes.map((size) => ({ ...abra!, size })) }],
      ]);
    const fitsInE = (size: Size, members: Map<string, PlacedSquad>) =>
      summonTargets({ ...abra!, size }, 'p1', members, '3').join.includes(home);

    expect(fitsInE('chico', e())).toBe(true);
    expect(fitsInE('mediano', e())).toBe(true);
    expect(fitsInE('grande', e())).toBe(false);
    expect(fitsInE('chico', e('chico'))).toBe(true);
    expect(fitsInE('chico', e('chico', 'chico'))).toBe(false);
    expect(fitsInE('chico', e('mediano'))).toBe(false);
    expect(fitsInE('infimo', e('mediano', 'infimo', 'infimo'))).toBe(true);
  });

  it('exige los recursos y un lugar, y los consume', () => {
    const open = { create: spots, join: [] };
    expect(summonProblem(corsola!, resources, open, '3')).toBeNull();
    expect(summonProblem(onix!, resources, open, '3')).toBe('No tenés los recursos');
    expect(summonProblem(corsola!, resources, { create: [], join: [] }, '3')).toBe('No hay lugar junto a tu personaje');
    expect(pay(corsola!.cost, resources)).toEqual({ pokeball: 0, superball: 0, ultraball: 0 });
  });
});
