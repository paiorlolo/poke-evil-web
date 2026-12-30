import { describe, expect, it } from 'vitest';
import { MAX_PLAYERS, PLAYERS, assignOwners } from './players';

describe('jugadores', () => {
  it('no supera el máximo', () => {
    expect(PLAYERS.length).toBeLessThanOrEqual(MAX_PLAYERS);
  });

  it('muestra los tres estados de habilidad', () => {
    expect(new Set(PLAYERS.map((player) => player.ability)).size).toBe(3);
  });

  it('reparte las criaturas entre jugadores y neutrales', () => {
    const owners = assignOwners(47);
    const count = (id: string) => owners.filter((owner) => owner === id).length;
    expect(owners).toHaveLength(47);
    expect(count('neutral')).toBe(9);
    for (const player of PLAYERS) expect(count(player.id)).toBeGreaterThanOrEqual(9);
  });
});
