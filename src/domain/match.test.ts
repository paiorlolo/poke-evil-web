import { describe, expect, it } from 'vitest';
import { combine } from './combine';
import { CHARACTERS, trainerUnit } from './characters';
import { QUICK_MATCH } from './match';
import { moveSquad, walkable } from './move';
import { createPlayers } from './players';
import { initialSquads, trainerSpot, unitsOf } from './summon';

describe('partida', () => {
  it('sienta a dos jugadores en fogatas opuestas, con su color y personaje', () => {
    const players = createPlayers([
      { character: 'blaine', color: 'verde' },
      { character: 'koga', color: 'rojo' },
    ]);
    expect(players.map((player) => player.id)).toEqual(['p1', 'p3']);
    expect(players[0]).toMatchObject({ name: 'Jugador 1', colorId: 'verde', ability: 'ready' });
    expect([...initialSquads(players).values()].map((squad) => squad.trainers)).toEqual([['blaine'], ['koga']]);
    expect(QUICK_MATCH.players[0]!.ability).toBe('permanent');
  });

  it('cada personaje aporta sus capacidades', () => {
    expect(CHARACTERS).toHaveLength(5);
    expect(combine([trainerUnit('brock')])).toMatchObject({ items: 4, uses: 4, casting: undefined });
    expect(combine([trainerUnit('koga')])).toMatchObject({ items: 2, casting: 5, movement: 3 });
  });

  it('el personaje sigue siendo el mismo al juntarse con otro escuadrón', () => {
    const placed = initialSquads(createPlayers([{ character: 'koga', color: 'rojo' }, { character: 'blaine', color: 'azul' }]));
    const home = trainerSpot('p1', placed);
    const [q, r] = home.split(',').map(Number) as [number, number];
    const next = [`${q + 1},${r}`, `${q - 1},${r}`].find((id) => walkable(id))!;
    placed.set(next, { owner: 'p1', squad: '1', members: [] });
    const merged = moveSquad(home, next, placed).placed.get(next)!;
    expect(unitsOf(merged)[0]!.name).toBe('Koga');
  });
});
