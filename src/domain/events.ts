/**
 * Eventos: cartas mezcladas en los mazos que no van a la mano. Se encolan al robarlas, se repone la carta del
 * mismo mazo y se resuelven, en orden de llegada, al final del turno del jugador activo.
 */
import { perDeck, type Deck, type PokemonCard } from './cards';
import { draw, shuffle } from './piles';
import type { PlayerId } from './players';
import type { Squad } from './squads';

/** Las 28 formas de Unown; cada nombre es el de su imagen en `public/events/unown/`. */
export const UNOWNS: readonly string[] = [...'abcdefghijklmnopqrstuvwxyz', 'exclamacion', 'pregunta'];

/** Textos de los eventos. Por ahora hay uno solo y ninguno tiene efecto en la partida. */
export const EVENT_TEXTS: readonly string[] = [
  'Roba una carta de excavación. Coloca la loseta indicada a 1d12 espacios de la entrada de tu guarida. Ignora los eventos robados. Lanza 1d4 para aparición de carta. Coloca esa carta en el espacio más alejado de la loseta recién colocada.',
];

/** Eventos mezclados en cada mazo. */
export const EVENT_COUNTS: Record<Deck, number> = { pokeball: 4, superball: 6, ultraball: 8, masterball: 10 };

export type ExcavationEffect = 'dos-losetas' | 'descartes' | 'marcha' | 'pokemon' | 'portales' | 'portal-cercano' | 'loseta-portal';

export interface EventCard {
  kind: 'evento';
  /** Única en la partida. */
  name: string;
  /** Mazo del que sale: da el color del borde. */
  deck: Deck | 'excavacion';
  unown: string;
  text: string;
  /** Solo los del mazo de excavación hacen algo al resolverse. */
  effect?: ExcavationEffect;
  /** Quién excavó y desde dónde, y la loseta que resultó. */
  origin?: { owner: PlayerId; squad: Squad; spot: string };
  tile?: readonly string[];
}

export type DeckCard = PokemonCard | EventCard;

export const isEvent = (card: DeckCard): card is EventCard => 'kind' in card;

const pick = <T>(values: readonly T[], random: () => number) => values[Math.floor(random() * values.length)]!;

/** Mezcla en cada mazo sus eventos, con un Unown al azar en cada uno. */
export function addEvents(
  decks: Record<Deck, readonly PokemonCard[]>,
  random: () => number = Math.random,
): Record<Deck, readonly DeckCard[]> {
  return perDeck((deck) => {
    const events = Array.from(
      { length: EVENT_COUNTS[deck] },
      (_, i): EventCard => ({
        kind: 'evento',
        name: `Evento Unown ${deck} ${i + 1}`,
        deck,
        unown: pick(UNOWNS, random),
        text: pick(EVENT_TEXTS, random),
      }),
    );
    return shuffle<DeckCard>([...decks[deck], ...events], random);
  });
}

/**
 * Roba hasta que salga una carta que no sea evento. `card` falta si el mazo se agota antes; `events` van en el
 * orden en que salieron.
 */
export function drawCard(pile: readonly DeckCard[]) {
  const events: EventCard[] = [];
  let rest = pile;
  for (let top = draw(rest); top; top = draw(rest)) {
    rest = top.rest;
    if (!isEvent(top.card)) return { events, card: top.card, rest };
    events.push(top.card);
  }
  return { events, card: undefined, rest };
}
