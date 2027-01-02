import { describe, expect, it } from 'vitest';
import { canChooseFace, faceOf, type PlacedSquad } from './summon';
import { TEST_CARDS } from './testCards';

const [first, second] = TEST_CARDS.pokeball;
const squad: PlacedSquad = { owner: 'p1', squad: '1', members: [first!, second!] };

describe('representante del escuadrón', () => {
  it('es el Pokémon elegido, mientras siga en el escuadrón', () => {
    const faces = { 'p1-1': second!.name };
    expect(faceOf(squad, faces)).toBe(second);
    expect(faceOf({ ...squad, members: [first!] }, faces)).toBeUndefined();
  });

  it('no se puede cambiar en el E ni en un escuadrón con Jessie o James', () => {
    const locked: PlacedSquad[] = [
      { ...squad, squad: 'E', trainers: ['giovanni'] },
      { ...squad, trainers: ['jessie'] },
      { ...squad, trainers: ['james'] },
    ];
    for (const placed of locked) {
      expect(canChooseFace(placed)).toBe(false);
      expect(faceOf(placed, { [`p1-${placed.squad}`]: second!.name })).toBeUndefined();
    }
  });
});
