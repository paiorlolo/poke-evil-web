import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP, key } from './board';
import { neighbors } from './hex';
import { SAMPLE_HAND, type Size } from './cards';
import { availableTasks, canDig, canEnter, extendPath, movementOf, moveSquad, reachable, splitSquad, splitTargets, walkable } from './move';
import type { PlayerId } from './players';
import type { Squad } from './squads';
import { initialSquads, trainerSpot, type PlacedSquad } from './summon';

const { camps: CAMPS, cells: CELLS, tunnels: INITIAL_TUNNELS } = FOUR_PLAYER_MAP;
const abra = SAMPLE_HAND[1]!;
const squadOf = (squad: Squad, sizes: Size[], owner: PlayerId = 'p1'): PlacedSquad => ({
  owner,
  squad,
  members: sizes.map((size) => ({ ...abra, size, movement: 2 })),
});
const home = trainerSpot('p1', initialSquads());
const around = [...reachable(home, initialSquads()).values()].filter((path) => path.length === 2).map((path) => path[1]!);
const [a, b] = around as [string, string];

describe('movimiento', () => {
  it('el personaje mueve 3 y un escuadrón, como su integrante más lento', () => {
    expect(movementOf(initialSquads().get(home)!)).toBe(3);
    expect(movementOf(squadOf('E', ['chico']))).toBe(2);
  });

  it('no pisa fogatas y llega solo hasta donde alcanza', () => {
    for (const camp of CAMPS.keys()) expect(walkable(camp)).toBe(false);
    const paths = [...reachable(home, initialSquads()).values()];
    expect(Math.max(...paths.map((path) => path.length))).toBe(4);
  });

  it('no atraviesa escuadrones ajenos, y los propios solo si juntos caben', () => {
    const placed = (there: PlacedSquad) => new Map(initialSquads()).set(a, squadOf('1', ['grande'])).set(b, there);
    expect(canEnter(a, b, placed(squadOf('2', ['infimo'], 'p2')))).toBe(false);
    expect(canEnter(a, b, placed(squadOf('2', ['chico'])))).toBe(false);
    expect(canEnter(a, b, placed(squadOf('2', ['infimo'])))).toBe(true);
    expect(canEnter(b, a, placed(squadOf('2', ['infimo'])))).toBe(true);
    const small = new Map(initialSquads()).set(a, squadOf('1', ['chico'])).set(b, squadOf('2', ['chico', 'chico']));
    expect(canEnter(a, b, small)).toBe(true);
  });

  it('junta los escuadrones: queda el E o el del destino', () => {
    const placed = new Map(initialSquads()).set(a, squadOf('1', ['chico'])).set(b, squadOf('2', ['chico']));
    const merged = moveSquad(a, b, placed);
    expect(merged.freed).toBe('1');
    expect(merged.placed.get(b)).toMatchObject({ squad: '2' });
    expect(merged.placed.has(a)).toBe(false);
    const trainer = moveSquad(home, b, placed);
    expect(trainer.freed).toBe('2');
    expect(trainer.placed.get(b)).toMatchObject({ squad: 'E' });
  });

  it('excava solo con poder de excavación, y moverse lo interrumpe', () => {
    expect(canDig(initialSquads().get(home)!)).toBe(false);
    const digger = squadOf('1', ['chico']);
    expect(canDig({ ...digger, members: [{ ...abra, dig: 2 }] })).toBe(true);
    const placed = new Map(initialSquads()).set(a, { ...digger, task: 'excavar' as const });
    expect(moveSquad(a, b, placed).placed.get(b)!.task).toBeUndefined();
  });

  it('separa un Pokémon a una casilla vacía o a un escuadrón donde quepa', () => {
    const placed = new Map(initialSquads()).set(a, squadOf('1', ['chico', 'grande']));
    const { create, join } = splitTargets(a, 1, placed);
    expect(join).not.toContain(home);
    expect(splitTargets(a, 0, placed).join).toContain(home);
    const to = create[0]!;
    const result = splitSquad(a, 0, to, '2', placed);
    expect(result.get(to)).toMatchObject({ squad: '2', members: [{ size: 'chico' }] });
    expect(result.get(a)!.members.map((member) => member.size)).toEqual(['grande']);
    expect(splitSquad(a, 0, home, '2', placed).get(home)!.members).toHaveLength(1);
  });

  it('excava junto a montaña y derrumba junto a espacio excavado', () => {
    const digger = { ...squadOf('1', ['chico']), members: [{ ...abra, dig: 2 }] };
    const open = CELLS.find(
      (cell) => INITIAL_TUNNELS.has(key(cell)) && neighbors(cell).every((n) => INITIAL_TUNNELS.has(key(n))),
    )!;
    const wall = CELLS.find((cell) => {
      const around = neighbors(cell).map(key);
      const diggable = (id: string) => !INITIAL_TUNNELS.has(id) && !FOUR_PLAYER_MAP.bedrock.has(id);
      return INITIAL_TUNNELS.has(key(cell)) && around.some(diggable) && around.some((id) => INITIAL_TUNNELS.has(id));
    })!;
    expect(availableTasks(key(open), new Map([[key(open), digger]]))).toEqual(['derrumbar']);
    expect(availableTasks(key(wall), new Map([[key(wall), digger]]))).toContain('excavar');
    expect(availableTasks(home, initialSquads())).toEqual([]);
  });

  it('dibuja la ruta siguiendo al puntero y la recorta al volver', () => {
    const placed = initialSquads();
    const first = extendPath([home], a, home, placed);
    expect(first).toEqual([home, a]);
    expect(extendPath(first, home, home, placed)).toEqual([home]);
  });
});
