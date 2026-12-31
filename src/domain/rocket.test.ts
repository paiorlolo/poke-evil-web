import { describe, expect, it } from 'vitest';
import { canDivide, divide, moveSquad, splitSquad, splitTargets, walkable } from './move';
import { createPlayers } from './players';
import { initialSquads, trainerSpot, unitsOf, type PlacedSquad } from './summon';
import { TEST_CARDS } from './testCards';

const start = () =>
  initialSquads(createPlayers([{ character: 'giovanni', color: 'rojo' }, { character: 'brock', color: 'azul' }]));
const names = (squad: PlacedSquad) => unitsOf(squad).map((unit) => unit.name);
const ofSize = (size: string) => Object.values(TEST_CARDS).flat().find((card) => card.size === size)!;

describe('Equipo Rocket', () => {
  it('reemplaza a Giovanni por James y Jessie en el mismo escuadrón', () => {
    const placed = start();
    const home = trainerSpot('p1', placed);
    expect(canDivide(home, placed)).toBe(true);
    const divided = divide(home, placed);
    expect(names(divided.get(home)!)).toEqual(['James', 'Jessie']);
    expect(unitsOf(divided.get(home)!)[0]).toMatchObject({ items: 1, uses: 1, size: 'chico', stats: { atq: 6, vel: 6 } });
    expect(canDivide(home, divided)).toBe(false);
  });

  it('no entra si no hay lugar para un chico más', () => {
    const placed = start();
    const home = trainerSpot('p1', placed);
    placed.set(home, { ...placed.get(home)!, members: [ofSize('mediano')] });
    expect(canDivide(home, placed)).toBe(false);
  });

  it('separa a uno de los dos, deja al otro en el E y se pueden volver a juntar', () => {
    const placed = start();
    const home = trainerSpot('p1', placed);
    const divided = divide(home, placed);
    const to = splitTargets(home, 1, divided).create.find((id) => walkable(id))!;
    const apart = splitSquad(home, 1, to, '1', divided);
    expect(names(apart.get(home)!)).toEqual(['James']);
    expect(names(apart.get(to)!)).toEqual(['Jessie']);
    // El E no puede quedarse sin entrenador.
    const crowded = new Map(apart).set(home, { ...apart.get(home)!, members: [ofSize('chico')] });
    expect(splitTargets(home, 0, crowded)).toEqual({ create: [], join: [] });
    const merged = moveSquad(to, home, crowded).placed.get(home)!;
    expect(names(merged).slice(0, 2)).toEqual(['James', 'Jessie']);
  });
});
