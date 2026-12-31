import { describe, expect, it } from 'vitest';
import { SAMPLE_DISCARDS } from './cards';
import { deal } from './deal';
import { QUICK_MATCH } from './match';
import { STARTERS } from './starters';
import { TEST_CARDS } from './testCards';
import { tradeOptions } from './trade';

describe('reparto inicial', () => {
  it('da a cada jugador una carta de cada mazo de ball y un starter distinto', () => {
    const { decks, hands } = deal(QUICK_MATCH.players);
    const all = Object.values(hands);
    expect(all).toHaveLength(4);
    for (const hand of all) expect(hand.map((card) => card.deck)).toEqual(['pokeball', 'superball', 'ultraball', undefined]);
    expect(new Set(all.map((hand) => hand[3]!.name)).size).toBe(4);
    expect(decks.pokeball).toHaveLength(TEST_CARDS.pokeball.length - 4);
    expect(decks.masterball).toHaveLength(TEST_CARDS.masterball.length);
  });

  it('los starters no se entregan por recursos', () => {
    for (const card of STARTERS) expect(tradeOptions(card)).toEqual([]);
  });

  // La mano identifica cada carta por su nombre.
  it('no repite nombres entre las cartas en juego', () => {
    const names = [...Object.values(TEST_CARDS).flat(), ...Object.values(SAMPLE_DISCARDS), ...STARTERS].map((card) => card.name);
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });
});
