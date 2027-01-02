import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP as map, key } from './board';
import { SHAPES, WORK, placements, reshape, work } from './excavation';
import { neighbors } from './hex';
import { initialSquads, trainerSpot, type PlacedSquad, type Task } from './summon';
import { TEST_CARDS } from './testCards';
import { createPlayers } from './players';

const digger = (dig: number): PlacedSquad => ({ owner: 'p1', squad: '1', members: [{ ...TEST_CARDS.pokeball[0]!, dig }] });

describe('tiempos de trabajo', () => {
  it('empieza con tres tiempos y cada repetición resta el poder', () => {
    const first = work(digger(2), 'excavar');
    expect(first).toMatchObject({ done: false, squad: { task: 'excavar', work: WORK, acted: true } });
    const second = work(first.squad, 'excavar');
    expect(second).toMatchObject({ done: false, squad: { work: 1 } });
    const third = work(second.squad, 'excavar');
    expect(third.done).toBe(true);
    expect(third.squad.task).toBeUndefined();
  });

  it('con poder 4 o más termina en el turno en que empieza', () => {
    expect(work(digger(4), 'derrumbar').done).toBe(true);
    expect(work(digger(3), 'derrumbar').done).toBe(false);
  });

  it('cambiar de acción empieza de nuevo', () => {
    const started = work(digger(1), 'excavar').squad;
    expect(work({ ...started, work: 1 }, 'derrumbar').squad.work).toBe(WORK);
  });
});

describe('colocación de las formas', () => {
  const players = createPlayers([
    { character: 'brock', color: 'rojo' },
    { character: 'giovanni', color: 'amarillo' },
    { character: 'koga', color: 'azul' },
    { character: 'sabrina', color: 'verde' },
  ]);
  const home = trainerSpot('p1', initialSquads(players, map));
  const around = (id: string) => {
    const [q, r] = id.split(',').map(Number) as [number, number];
    return neighbors({ q, r }).map(key);
  };

  it.each<Task>(['excavar', 'derrumbar'])('al %s apoya un punto inicial junto al escuadrón y respeta lo prohibido', (task) => {
    let total = 0;
    for (const spot of map.tunnels) {
      for (const shape of SHAPES) {
        for (const { anchor, cells, starts } of placements(shape, spot, task, map)) {
          total++;
          expect(around(spot)).toContain(anchor);
          expect(starts).toContain(anchor);
          expect(map.tunnels.has(anchor)).toBe(task === 'derrumbar');
          expect(cells).toHaveLength(shape.cells.length);
          const banned = task === 'excavar' ? [map.bedrock] : [map.portals, map.camps];
          expect(cells.some((id) => banned.some((set) => set.has(id)))).toBe(false);
        }
      }
    }
    expect(total).toBeGreaterThan(0);
  }, 30000);

  it('desde la guarida se puede derrumbar', () => {
    expect(placements(SHAPES[1]!, home, 'derrumbar', map).length).toBeGreaterThan(0);
  });

  it('solo el Templo, el Sagrario y la Sala del trono abren un portal, y solo al excavar', () => {
    expect(SHAPES.filter((shape) => shape.portal !== undefined).map((shape) => shape.name)).toEqual(['Sala del trono', 'Sagrario', 'Templo']);
    for (const shape of SHAPES) {
      if (shape.portal !== undefined) expect(shape.starts).not.toContain(shape.portal);
    }
    const throne = SHAPES[4]!;
    const spot = [...map.tunnels].find((id) => placements(throne, id, 'excavar', map).length > 0)!;
    const dug = placements(throne, spot, 'excavar', map);
    expect(dug.length).toBeGreaterThan(0);
    for (const { cells, portal } of dug) expect(portal).toBe(cells[3]);
    expect(placements(throne, spot, 'derrumbar', map).every((option) => option.portal === undefined)).toBe(true);
    // No se abre debajo de alguien.
    const taken = new Set([dug[0]!.portal!]);
    expect(placements(throne, spot, 'excavar', map, taken).some((option) => taken.has(option.portal!))).toBe(false);
  });

  it('excavar agrega terreno y derrumbar lo quita', () => {
    expect([...reshape(new Set(['a']), ['b'], 'excavar')]).toEqual(['a', 'b']);
    expect([...reshape(new Set(['a', 'b']), ['b'], 'derrumbar')]).toEqual(['a']);
  });
});
