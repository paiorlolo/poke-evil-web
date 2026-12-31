import { describe, expect, it } from 'vitest';
import { QUICK_MATCH } from './match';
import { MAX_PLAYERS } from './players';

const { players } = QUICK_MATCH;

describe('jugadores', () => {
  it('no supera el máximo', () => {
    expect(players.length).toBeLessThanOrEqual(MAX_PLAYERS);
  });

  it('toma el estado de la habilidad de cada personaje', () => {
    expect(players.map((player) => player.ability)).toEqual(['permanent', 'ready', 'ready', 'ready']);
  });
});
