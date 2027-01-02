import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP as map } from './board';
import { pendingSquads } from './move';
import { createPlayers } from './players';
import { initialSquads, trainerSpot } from './summon';

const players = createPlayers([
  { character: 'brock', color: 'rojo' },
  { character: 'giovanni', color: 'amarillo' },
  { character: 'koga', color: 'azul' },
  { character: 'sabrina', color: 'verde' },
]);
const placed = initialSquads(players, map);
const home = trainerSpot('p1', placed);

describe('pendientes al finalizar el turno', () => {
  it('avisa del E que todavía puede moverse y actuar', () => {
    expect(pendingSquads('p1', placed, map)).toEqual([{ squad: 'E', move: true, action: true }]);
  });

  it('no avisa cuando ya gastó las dos cosas', () => {
    const spent = new Map(placed).set(home, { ...placed.get(home)!, moved: true, acted: true });
    expect(pendingSquads('p1', spent, map)).toEqual([]);
  });

  it('solo cuenta lo que de verdad se puede hacer', () => {
    // Ya caminó: no puede entrenar, y sin poder de excavación no le queda ninguna acción.
    const moved = new Map(placed).set(home, { ...placed.get(home)!, moved: true });
    expect(pendingSquads('p1', moved, map)).toEqual([]);
    // Con algo para invocar, al E sí le queda la acción aunque haya caminado.
    expect(pendingSquads('p1', moved, map, true)).toEqual([{ squad: 'E', move: false, action: true }]);
    const acted = new Map(placed).set(home, { ...placed.get(home)!, acted: true });
    expect(pendingSquads('p1', acted, map)).toEqual([{ squad: 'E', move: true, action: false }]);
  });
});
