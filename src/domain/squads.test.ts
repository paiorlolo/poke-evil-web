import { describe, expect, it } from 'vitest';
import { QUICK_MATCH } from './match';
import type { Size } from './cards';
import { fits, isInPlay, largest, nextSquad, squadsFor } from './squads';

describe('escuadrones', () => {
  it('mantiene siempre en juego el escuadrón E', () => {
    expect(isInPlay('E', [])).toBe(true);
    expect(isInPlay('1', [])).toBe(false);
    expect(isInPlay('1', ['1'])).toBe(true);
  });

  it('da un séptimo escuadrón a un solo jugador', () => {
    expect(squadsFor(false)).toHaveLength(6);
    expect(squadsFor(true)).toHaveLength(7);
    expect(QUICK_MATCH.players.filter((player) => player.extraSquad).map((player) => player.character)).toEqual(['giovanni']);
  });

  it('crea el primer escuadrón libre, hasta agotarlos', () => {
    expect(nextSquad(['1', '2', '6'], true)).toBe('3');
    expect(nextSquad(['1', '2', '3', '4', '5'], true)).toBe('6');
    expect(nextSquad(['1', '2', '3', '4', '5'], false)).toBeUndefined();
  });

  it('admite 3 chicos, 1 chico y 1 mediano, o 1 grande', () => {
    expect(fits(['chico', 'chico'], 'chico')).toBe(true);
    expect(fits(['mediano'], 'chico')).toBe(true);
    expect(fits([], 'grande')).toBe(true);
    const rejected: [Size[], Size][] = [
      [['chico', 'chico', 'chico'], 'chico'],
      [['mediano'], 'mediano'],
      [['chico', 'chico'], 'mediano'],
      [['chico'], 'grande'],
      [['grande'], 'chico'],
    ];
    for (const [members, size] of rejected) expect(fits(members, size)).toBe(false);
  });

  it('suma ínfimos sin límite', () => {
    expect(fits(['grande'], 'infimo')).toBe(true);
    expect(fits(['chico', 'chico', 'chico', 'infimo', 'infimo'], 'infimo')).toBe(true);
    expect(fits(['infimo', 'infimo', 'infimo', 'infimo'], 'grande')).toBe(true);
  });

  it('se representa con su integrante más grande, o el primero si empatan', () => {
    const member = (name: string, size: Size) => ({ name, size });
    expect(largest([member('a', 'chico'), member('b', 'mediano'), member('c', 'infimo')]).name).toBe('b');
    expect(largest([member('a', 'chico'), member('b', 'chico')]).name).toBe('a');
  });
});
