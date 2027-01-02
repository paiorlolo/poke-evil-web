import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP } from './board';
import type { PokemonCard } from './cards';
import { bestFirst, fighters, matchOdds, matchWinner, playRound, resolveCombat, sideStats, sideUnits, statNeighbors, withEggs } from './combat';
import { combatPairs } from './move';
import type { PlacedSquad } from './summon';

const squad = (owner: PlacedSquad['owner'], blocked = true): PlacedSquad => ({ owner, squad: '1', members: [], blocked });

describe('marcas de combate', () => {
  it('hay una sola por cada par de enemigos trabados', () => {
    const placed = new Map([['0,0', squad('p1')], ['1,0', squad('neutral')]]);
    expect(combatPairs(placed)).toEqual([['0,0', '1,0']]);
  });

  it('no marca aliados ni enemigos que no están trabados', () => {
    expect(combatPairs(new Map([['0,0', squad('p1')], ['1,0', squad('p1')]]))).toEqual([]);
    expect(combatPairs(new Map([['0,0', squad('p1', false)], ['1,0', squad('p2', false)]]))).toEqual([]);
  });
});

describe('combate', () => {
  it('un huevo solo se puede atacar y, si cae, su jugador pierde', () => {
    const [nest] = [...FOUR_PLAYER_MAP.camps].find(([, owner]) => owner === 'p2')!;
    const field = withEggs(new Map([['0,0', { owner: 'p1', squad: '1', members: [], trainers: ['brock'] }]]), ['p1', 'p2']);
    expect(field.get(nest)).toMatchObject({ owner: 'p2', egg: true });
    const result = resolveCombat({ ataque: ['0,0'], defensa: [nest] }, 'ataque', field);
    expect(result).toMatchObject({ eliminated: 'p2', xp: 0, bonus: 0 });
    expect([...result.placed.keys()]).toEqual(['0,0']);
  });

  /** Pikachu de prueba: solo importan su tamaño y sus atributos. */
  const pokemon = (size: PokemonCard['size'], stat = 2): PokemonCard => ({
    name: 'Prueba',
    dex: 25,
    movement: 3,
    size,
    stats: { atq: stat, vit: stat, defEsp: stat, vel: stat, def: stat, atqEsp: stat },
    cost: {},
    keywords: [],
  });
  const balls = { pokeball: 1, superball: 0, ultraball: 2 };
  const own = (owner: PlacedSquad['owner'], name: PlacedSquad['squad'] = '1'): PlacedSquad => ({
    owner,
    squad: name,
    members: [pokemon('chico')],
    trainers: [],
    balls,
  });
  const map = FOUR_PLAYER_MAP;

  it('compite el atributo elegido y sus dos vecinos', () => {
    expect(statNeighbors('vit')).toEqual(['atq', 'defEsp']);
    expect(statNeighbors('atq')).toEqual(['atqEsp', 'vit']);
  });

  it('suma a los aliados pegados a los dos', () => {
    // 0,0 y 1,0 comparten como vecinos 1,-1 y 0,1.
    const placed = new Map([
      ['0,0', own('p1')],
      ['1,0', own('p2')],
      ['1,-1', own('p1', '2')],
      ['0,1', own('p2', '2')],
      ['2,0', own('p2', '3')],
    ]);
    expect(fighters('0,0', '1,0', placed)).toEqual({ ataque: ['0,0', '1,-1'], defensa: ['1,0', '0,1'] });
  });

  it('se gana con dos rondas y el empate no cuenta', () => {
    const stats = sideStats([pokemon('chico')]);
    const both = { ataque: stats, defensa: stats };
    const tie = playRound('atq', both, () => 0);
    expect(tie.winner).toBeUndefined();
    const values = [0.9, 0];
    const won = playRound('atq', both, () => values.shift()!);
    expect(won).toMatchObject({ dice: { ataque: 11, defensa: 1 }, winner: 'ataque' });
    expect(matchWinner([tie, won])).toBeUndefined();
    expect(matchWinner([tie, won, won])).toBe('ataque');
  });

  it('la probabilidad de un combate parejo es la mitad', () => {
    const stats = sideStats([pokemon('chico')]);
    expect(matchOdds('atq', stats, stats)).toBeCloseTo(0.5);
    expect(bestFirst({ ...stats, vel: 30 }, stats)).toBe('defEsp');
  });

  it('el vencedor saquea, gana una Superball por Pokémon y EXP', () => {
    const loser = { ...own('p2'), members: [pokemon('mediano'), pokemon('infimo')] };
    const placed = new Map([['0,0', own('p1')], ['1,0', loser]]);
    const result = resolveCombat({ ataque: ['0,0'], defensa: ['1,0'] }, 'ataque', placed, map);
    expect(result.placed.has('1,0')).toBe(false);
    expect(result.placed.get('0,0')!.balls).toEqual({ pokeball: 2, superball: 2, ultraball: 4 });
    expect(result).toMatchObject({ taken: 3, drops: [] });
    expect(result).toMatchObject({ winner: 'p1', xp: 7.5, bonus: 2 });
    expect(result.eliminated).toBeUndefined();
  });

  it('las cartas caen al suelo y, si gana un neutral, también las balls', () => {
    const berry = { kind: 'baya' as const, name: 'Baya' };
    const placed = new Map([['0,0', { ...own('p1'), items: [berry] }], ['1,0', own('neutral')]]);
    const sides = { ataque: ['0,0'], defensa: ['1,0'] };
    expect(resolveCombat(sides, 'defensa', placed, map).drops).toEqual([{ spot: '0,0', balls, cards: [berry] }]);
    const other = new Map([['0,0', own('p1')], ['1,0', { ...own('p2'), items: [berry] }]]);
    expect(resolveCombat(sides, 'ataque', other, map).drops).toEqual([
      { spot: '1,0', balls: { pokeball: 0, superball: 0, ultraball: 0 }, cards: [berry] },
    ]);
  });

  it('un neutral vale un tercio y no gana nada', () => {
    const placed = new Map([['0,0', own('p1')], ['1,0', own('neutral')]]);
    const sides = { ataque: ['0,0'], defensa: ['1,0'] };
    expect(resolveCombat(sides, 'ataque', placed, map).xp).toBe(1);
    expect(resolveCombat(sides, 'defensa', placed, map)).toMatchObject({ winner: 'neutral', xp: 0, bonus: 0 });
  });

  it('si cae el E, su jugador pierde con todos sus escuadrones', () => {
    const placed = new Map([
      ['0,0', own('p1')],
      ['1,0', own('p2', 'E')],
      ['5,0', own('p2', '2')],
    ]);
    const result = resolveCombat({ ataque: ['0,0'], defensa: ['1,0'] }, 'ataque', placed, map);
    expect(result.eliminated).toBe('p2');
    expect([...result.placed.keys()]).toEqual(['0,0']);
    expect(result.removed).toHaveLength(2);
  });

  it('el huevo pelea con quien está encima y, si cae, su jugador pierde', () => {
    const [nest] = [...map.camps].find(([, owner]) => owner === 'p2')!;
    const placed = new Map([[nest, own('p2')]]);
    const units = sideUnits([nest], placed, () => 'rojo', map);
    expect(sideStats(units).atq).toBe(7);
    const result = resolveCombat({ ataque: ['0,0'], defensa: [nest] }, 'ataque', new Map(placed).set('0,0', own('p1')), map);
    expect(result.eliminated).toBe('p2');
  });
});
