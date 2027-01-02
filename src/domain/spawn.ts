import { COST_BALLS, type Deck, type PokemonCard } from './cards';
import { draw } from './piles';
import type { Floor, Pile } from './loot';
import { addBalls, type PlacedSquad } from './summon';

/**
 * El escuadrón que está en `spot`, después de recorrer `path`, se lleva las balls sueltas por las que pasó. Los
 * montones con cartas no se recogen solos: van en `found`, para elegir qué llevarse. `left` es lo que sigue en
 * el suelo.
 */
export function pickUp(path: readonly string[], spot: string, placed: ReadonlyMap<string, PlacedSquad>, loot: Floor) {
  const left = new Map(loot);
  const found: string[] = [];
  let squad = placed.get(spot)!;
  for (const id of path) {
    const pile = left.get(id);
    if (!pile) continue;
    if (pile.cards.length > 0) {
      if (!found.includes(id)) found.push(id);
      continue;
    }
    squad = { ...squad, balls: addBalls(squad.balls, pile.balls) };
    left.delete(id);
  }
  return { placed: new Map(placed).set(spot, squad), left, found };
}

/** El mazo que indica la segunda tirada, del 1 al 4. */
export const SPAWN_DECKS: readonly Deck[] = ['pokeball', 'superball', 'ultraball', 'masterball'];

const d4 = (random: () => number) => Math.floor(random() * 4) + 1;

/** Lo que salió en un portal: las dos caras, para mostrarlas. */
export interface SpawnRoll {
  spot: string;
  kind: number;
  second: number;
}

/**
 * Tirada de aparición en cada uno de los `spots`, con dos dados de 4 caras. El primero dice qué aparece: 1 a 3,
 * balls (Pokeball, Superball o Ultraball); 4, una carta. El segundo, cuántas balls o de qué mazo sale la carta,
 * que queda en el mapa como neutral.
 */
export function spawn(
  spots: Iterable<string>,
  decks: Record<Deck, readonly PokemonCard[]>,
  random: () => number = Math.random,
) {
  const left = { ...decks };
  const loot = new Map<string, Pile>();
  const neutrals = new Map<string, PlacedSquad>();
  const rolls: SpawnRoll[] = [];
  for (const spot of spots) {
    const kind = d4(random);
    const second = d4(random);
    rolls.push({ spot, kind, second });
    const ball = COST_BALLS[kind - 1];
    if (ball) {
      loot.set(spot, { balls: addBalls(undefined, { [ball]: second }), cards: [] });
      continue;
    }
    const deck = SPAWN_DECKS[second - 1]!;
    const top = draw(left[deck]);
    if (!top) continue;
    left[deck] = top.rest;
    // Sin entrenadores: el número de escuadrón no significa nada para un neutral.
    neutrals.set(spot, { owner: 'neutral', squad: '1', members: [top.card], trainers: [] });
  }
  return { loot, neutrals, decks: left, rolls };
}
