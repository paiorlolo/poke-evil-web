/**
 * Mazo de excavación: al completarse una excavación se roba una carta, que dice la forma de la loseta y qué pasa.
 * Las cartas de evento (Unown) se encolan y se roba otra. Reglas en `md/EXCAVATION.md`.
 */
import { COST_BALLS, type Deck, type PokemonCard } from './cards';
import { drawCard, UNOWNS, type DeckCard, type EventCard, type ExcavationEffect } from './events';
import { SHAPES, type Shape } from './excavation';
import { distance } from './hex';
import { shuffle } from './piles';

/** Qué pasa al colocar la loseta. */
export type TileReward =
  | { kind: 'balls'; ball: (typeof COST_BALLS)[number] }
  | { kind: 'carta' }
  /** Una tirada de aparición. */
  | { kind: 'aparicion' }
  /** Sala del trono: una tirada; la carta va al portal. */
  | { kind: 'trono' }
  /** Sagrario y Templo: un Guardián sobre el portal nuevo y `rolls` tiradas. */
  | { kind: 'guardian'; rolls: number };

export interface TileCard {
  kind: 'loseta';
  shape: string;
  reward: TileReward;
  text: string;
}

export interface ExcavationEvent {
  kind: 'unown';
  effect: ExcavationEffect;
  text: string;
}

export type ExcavationCard = TileCard | ExcavationEvent;

const SPAWN = 'Coloca la loseta y realiza 1 tirada de aparición de excavación.';
const ballText = (name: string) => `Coloca la loseta y lanza 1d4 para determinar la cantidad de ${name} que recibe el escuadrón excavador.`;
const CARD_TEXT =
  'Coloca la loseta y lanza 1d4 para determinar tipo de carta. Coloca la carta en la nueva loseta en el espacio más alejado de los excavadores. Ignora cualquier evento robado.';
const GUARDIAN = (rolls: number) =>
  `Coloca la loseta con el portal lo más alejado posible de los excavadores. Roba un Guardián y colócalo encima del portal. Haz ${rolls} tiradas de aparición. Si es posible, forma una escuadra con el Guardián y las cartas robadas. Si sobra alguna carta, colócala adyacente al Guardián. Ignora cualquier evento robado. Coloca los recursos en el portal.`;

const tiles = (count: number, shape: string, text: string, reward: TileReward = { kind: 'aparicion' }): TileCard[] =>
  Array.from({ length: count }, () => ({ kind: 'loseta', shape, reward, text }));

/** Gruta, Antecámara y compañía solo traen tirada; Recodo y Túnel además reparten balls o una carta. */
const rewards = (shape: string): TileCard[] => [
  ...COST_BALLS.flatMap((ball) => tiles(1, shape, ballText(ball), { kind: 'balls', ball })),
  ...tiles(1, shape, CARD_TEXT, { kind: 'carta' }),
];

/** En el mismo orden que sus textos. */
const EFFECTS = ['dos-losetas', 'descartes', 'marcha', 'pokemon', 'portales', 'portal-cercano', 'loseta-portal'] as const;

export const EXCAVATION_EVENTS: readonly string[] = [
  'Roba dos cartas de excavación. Coloca las 2 losetas correspondientes en cualquier espacio legal del mapa. Ignora cualquier evento robado.',
  'Roba dos cartas a tu elección de cualquier pila de descartes. Las cartas van a tu mano.',
  'Todos los escuadrones Neutrales se mueven agotando todo su movimiento hacia el portal de aparición N° 1, deteniéndose si pasan por un espacio adyacente al escuadrón de cualquier jugador.',
  'Roba cartas del mazo de Pokeball hasta que aparezca un Pokémon. Colócalo en la nueva loseta excavada a una distancia de 2 espacios de los excavadores. Este Pokémon obliga a la escuadra excavadora a retirarse y alejarse lo máximo posible gastando todos sus puntos de movimiento (por más que se hayan movido este turno). Ignora cualquier otro tipo de carta robada.',
  'Realiza 1 tirada de aparición en todos los portales y coloca el resultado en cada portal. Ignora cualquier evento robado.',
  'Realiza 1 tirada de aparición y coloca el resultado en el portal de aparición más cercano (directamente, contando espacios no transitables) a los excavadores. Ignora cualquier evento robado.',
  'Roba una carta de excavación y coloca la loseta a 1d4 espacios de un portal numerado o portal de sala de trono a tu elección. Ignora cualquier evento robado.',
];

export const EXCAVATION_CARDS: readonly ExcavationCard[] = [
  ...tiles(4, 'Gruta', SPAWN),
  ...rewards('Recodo'),
  ...tiles(8, 'Túnel', SPAWN),
  ...rewards('Túnel'),
  ...tiles(4, 'Antecámara', SPAWN),
  ...tiles(4, 'Gran Corredor', SPAWN),
  ...tiles(2, 'Sala del trono', 'Coloca la loseta y realiza 1 tirada de aparición de excavación. Si es una carta, colócala en el portal. Los recursos los obtiene la escuadra excavadora.', { kind: 'trono' }),
  ...tiles(2, 'Sagrario', GUARDIAN(2), { kind: 'guardian', rolls: 2 }),
  ...tiles(2, 'Templo', GUARDIAN(3), { kind: 'guardian', rolls: 3 }),
  ...EXCAVATION_EVENTS.map((text, i): ExcavationEvent => ({ kind: 'unown', effect: EFFECTS[i]!, text })),
];

export const shapeOf = (card: TileCard): Shape => SHAPES.find((shape) => shape.name === card.shape)!;

/**
 * Roba hasta la primera loseta; los eventos que salgan antes van en `events`, en orden. Con el mazo agotado se
 * vuelve a mezclar entero.
 */
export function drawTile(deck: readonly ExcavationCard[], random: () => number = Math.random) {
  const events: ExcavationEvent[] = [];
  let rest = deck;
  for (;;) {
    if (rest.length === 0) rest = shuffle(EXCAVATION_CARDS, random);
    const card = rest[rest.length - 1]!;
    rest = rest.slice(0, -1);
    if (card.kind === 'loseta') return { card, events, rest };
    events.push(card);
  }
}

/** Un evento de excavación como carta para la cola: marco marrón. `number` lo distingue de los demás. */
export const queuedEvent = (event: ExcavationEvent, number: number, random: () => number = Math.random): EventCard => ({
  kind: 'evento',
  name: `Evento de excavación ${number}`,
  deck: 'excavacion',
  unown: UNOWNS[Math.floor(random() * UNOWNS.length)]!,
  text: event.text,
  effect: event.effect,
});

/** La carta que manda el d4 sale de su mazo, salteando los eventos. */
export function drawReward(decks: Record<Deck, readonly DeckCard[]>, deck: Deck): { card?: PokemonCard; decks: Record<Deck, readonly DeckCard[]> } {
  const { card, rest } = drawCard(decks[deck]);
  return { card, decks: { ...decks, [deck]: rest } };
}

/** De los hexágonos de la loseta, el libre que quede más lejos de los excavadores. */
export function farthest(cells: readonly string[], from: string, taken: (id: string) => boolean): string | undefined {
  const hex = (id: string) => {
    const [q, r] = id.split(',').map(Number) as [number, number];
    return { q, r };
  };
  return [...cells].filter((id) => !taken(id)).sort((a, b) => distance(hex(b), hex(from)) - distance(hex(a), hex(from)))[0];
}
