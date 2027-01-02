import { describe, expect, it } from 'vitest';
import { QUICK_MATCH } from './match';
import { MAX_PLAYERS, drawCharacters } from './players';

const { players } = QUICK_MATCH;

describe('jugadores', () => {
  it('no supera el máximo', () => {
    expect(players.length).toBeLessThanOrEqual(MAX_PLAYERS);
  });

  it('toma el estado de la habilidad de cada personaje', () => {
    expect(players.map((player) => player.ability)).toEqual(['permanent', 'ready', 'ready', 'ready']);
  });
});

describe('personajes al azar', () => {
  it('sortea entre los libres y no repite', () => {
    for (let i = 0; i < 50; i++) {
      const picks = drawCharacters([
        { character: 'azar', color: 'rojo' },
        { character: 'koga', color: 'amarillo' },
        { character: 'azar', color: 'azul' },
        { character: 'azar', color: 'verde' },
      ]);
      expect(picks[1]!.character).toBe('koga');
      expect(new Set(picks.map((pick) => pick.character)).size).toBe(4);
    }
  });
});
