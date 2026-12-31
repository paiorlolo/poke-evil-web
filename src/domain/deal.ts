import { perDeck, type Deck, type PokemonCard } from './cards';
import { draw, shuffle } from './piles';
import type { PlayerId } from './players';
import { STARTERS } from './starters';
import { TEST_CARDS } from './testCards';

/** Mazos de los que cada jugador recibe una carta al empezar. */
const OPENING: readonly Deck[] = ['pokeball', 'superball', 'ultraball'];

/** Mazos barajados y mano inicial de cada jugador: una carta de cada mazo de `OPENING` y un starter distinto. */
export function deal(players: readonly { id: PlayerId }[], random: () => number = Math.random) {
  const decks: Record<Deck, readonly PokemonCard[]> = perDeck((deck) => shuffle(TEST_CARDS[deck], random));
  const starters = shuffle(STARTERS, random);
  const hands = {} as Record<PlayerId, readonly PokemonCard[]>;
  players.forEach(({ id }, i) => {
    const drawn = OPENING.map((deck) => {
      const top = draw(decks[deck])!;
      decks[deck] = top.rest;
      return top.card;
    });
    hands[id] = [...drawn, starters[i]!];
  });
  return { decks, hands };
}
