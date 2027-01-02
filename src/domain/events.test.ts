import { describe, expect, it } from 'vitest';
import { perDeck } from './cards';
import { EVENT_COUNTS, addEvents, drawCard, isEvent, type EventCard } from './events';
import { TEST_CARDS } from './testCards';

const event = (name: string): EventCard => ({ kind: 'evento', name, deck: 'pokeball', unown: 'a', text: '' });
const pokemon = TEST_CARDS.pokeball[0]!;

describe('eventos', () => {
  it('mezcla en cada mazo su cantidad de eventos sin quitar cartas', () => {
    const decks = addEvents(perDeck((deck) => TEST_CARDS[deck]));
    for (const deck of ['pokeball', 'superball', 'ultraball', 'masterball'] as const) {
      expect(decks[deck].filter(isEvent)).toHaveLength(EVENT_COUNTS[deck]);
      expect(decks[deck].filter((card) => !isEvent(card))).toHaveLength(TEST_CARDS[deck].length);
    }
  });

  it('repone del mismo mazo hasta que sale una carta que no es evento, en orden', () => {
    const result = drawCard([pokemon, pokemon, event('segundo'), event('primero')]);
    expect(result.events.map((card) => card.name)).toEqual(['primero', 'segundo']);
    expect(result.card).toBe(pokemon);
    expect(result.rest).toEqual([pokemon]);
  });

  it('un mazo que solo tiene eventos no entrega carta', () => {
    expect(drawCard([event('único')])).toEqual({ events: [event('único')], card: undefined, rest: [] });
  });
});
