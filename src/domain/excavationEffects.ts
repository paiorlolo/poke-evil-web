/** Tiradas de aparición de la excavación y efectos de sus eventos Unown. Reglas en `md/EXCAVATION.md`. */
import { key, type GameMap } from './board';
import { COST_BALLS, type Deck, type PokemonCard } from './cards';
import { drawCard, type DeckCard } from './events';
import { distance, neighbors, type Hex } from './hex';
import { movementOf, reachable, walkable, walkSquad } from './move';
import { SPAWN_DECKS } from './spawn';
import { fits } from './squads';
import { addBalls, unitsOf, type Balls, type PlacedSquad } from './summon';

type Placed = ReadonlyMap<string, PlacedSquad>;
type Decks = Record<Deck, readonly DeckCard[]>;

export const hexOf = (id: string): Hex => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};
const gap = (a: string, b: string) => distance(hexOf(a), hexOf(b));
const around = (id: string) => neighbors(hexOf(id)).map(key);

export interface TileSpawn {
  roll: { kind: number; second: number };
  balls?: Balls;
  card?: PokemonCard;
  decks: Decks;
}

/** Una tirada de aparición: 2d4 como la de los portales, ignorando los eventos robados. */
export function tileSpawn(decks: Decks, random: () => number = Math.random): TileSpawn {
  const d4 = () => Math.floor(random() * 4) + 1;
  const roll = { kind: d4(), second: d4() };
  const ball = COST_BALLS[roll.kind - 1];
  if (ball) return { roll, balls: addBalls(undefined, { [ball]: roll.second }), decks };
  const deck = SPAWN_DECKS[roll.second - 1]!;
  const { card, rest } = drawCard(decks[deck]);
  return { roll, card, decks: { ...decks, [deck]: rest } };
}

/** Hexágono libre donde puede quedar un neutral recién aparecido. */
export const vacant = (id: string, placed: Placed, map: GameMap) => walkable(id, map) && !placed.has(id);

const neutral = (card: PokemonCard): PlacedSquad => ({ owner: 'neutral', squad: '1', members: [card], trainers: [] });

/**
 * La carta aparecida va a `at`: ahí se suma al neutral que haya, si entra; si no, queda en el primer hexágono
 * libre de `near` o, sin ninguno, en el libre más cercano.
 */
export function addNeutral(placed: Placed, card: PokemonCard, at: string, map: GameMap, near: readonly string[] = []): { placed: Map<string, PlacedSquad>; spot?: string } {
  const result = new Map(placed);
  const there = placed.get(at);
  if (there && there.owner === 'neutral' && fits(unitsOf(there), card)) {
    return { placed: result.set(at, { ...there, members: [...there.members, card] }), spot: at };
  }
  // Sobre un portal o un hexágono vacío puede aparecer directamente.
  if (!there && map.tunnels.has(at) && !map.camps.has(at)) return { placed: result.set(at, neutral(card)), spot: at };
  const free = (id: string) => vacant(id, placed, map);
  const spot = near.find(free) ?? [...map.tunnels].filter(free).sort((a, b) => gap(a, at) - gap(b, at))[0];
  if (spot) result.set(spot, neutral(card));
  return { placed: result, spot };
}

/** Pasos hasta `goal` desde cada hexágono transitable (por los portales se pasa). */
function stepsTo(goal: string, map: GameMap): ReadonlyMap<string, number> {
  const steps = new Map([[goal, 0]]);
  for (const [id, n] of steps) {
    for (const next of around(id)) {
      if (!steps.has(next) && map.tunnels.has(next) && !map.camps.has(next)) steps.set(next, n + 1);
    }
  }
  return steps;
}

/**
 * Cada neutral gasta su movimiento hacia `goal`, y frena al quedar junto a un escuadrón de un jugador. Van
 * primero los que están más cerca, para dejar lugar a los de atrás.
 */
export function march(placed: Placed, goal: string, map: GameMap): Map<string, PlacedSquad> {
  const steps = stepsTo(goal, map);
  const foeBeside = (id: string, current: Placed) => around(id).some((n) => current.has(n) && current.get(n)!.owner !== 'neutral');
  let result = new Map(placed);
  const order = [...placed]
    .filter(([spot, squad]) => squad.owner === 'neutral' && steps.has(spot))
    .sort(([a], [b]) => steps.get(a)! - steps.get(b)!);
  for (const [from, squad] of order) {
    if (foeBeside(from, result)) continue;
    let at = from;
    let stop = from;
    let walked = 0;
    for (let i = 1; i <= movementOf(squad); i++) {
      const next = around(at).find((id) => (steps.get(id) ?? Infinity) < steps.get(at)! && (!result.has(id) || id === from));
      if (!next) break;
      at = next;
      if (!map.portals.has(at)) [stop, walked] = [at, i];
      if (foeBeside(at, result)) break;
    }
    if (stop !== from) result = new Map(walkSquad(from, stop, walked, result, map).placed);
  }
  return result;
}

/** El hexágono libre a dos espacios de `from`, prefiriendo los de la loseta nueva. */
export function twoAway(from: string, placed: Placed, map: GameMap, tile: readonly string[] = []): string | undefined {
  const free = (id: string) => gap(id, from) === 2 && vacant(id, placed, map);
  return tile.find(free) ?? [...map.tunnels].find(free);
}

/** El escuadrón de `from` huye de `threat` con todo su movimiento, aunque ya se hubiera movido. */
export function retreat(from: string, threat: string, placed: Placed, map: GameMap): { placed: Map<string, PlacedSquad>; to: string } {
  const { task: _, work: __, moved: ___, held: ____, blocked: _____, confused: ______, ...rest } = placed.get(from)!;
  const ready = new Map(placed).set(from, { ...rest, steps: 0 });
  const paths = reachable(from, ready, map);
  const to = [...paths]
    .filter(([id]) => id === from || (!ready.has(id) && !map.portals.has(id)))
    .sort(([a, pa], [b, pb]) => gap(b, threat) - gap(a, threat) || pb.length - pa.length)[0]![0];
  if (to === from) return { placed: ready, to };
  return { placed: new Map(walkSquad(from, to, paths.get(to)!.length - 1, ready, map).placed), to };
}

/** El portal más cercano en línea recta, cuente o no con terreno transitable en el medio. */
export const nearestPortal = (from: string, map: GameMap) => [...map.portals].sort((a, b) => gap(a, from) - gap(b, from))[0];

const diggable = (id: string, board: ReadonlySet<string>, map: GameMap) =>
  board.has(id) && !map.tunnels.has(id) && !map.bedrock.has(id) && !map.portals.has(id) && !map.camps.has(id);

/** «Cualquier espacio legal»: toda montaña excavable pegada a terreno ya excavado. */
export function anywhere(map: GameMap): string[] {
  const board = new Set(map.cells.map(key));
  return [...board].filter((id) => diggable(id, board, map) && around(id).some((n) => map.tunnels.has(n)));
}

/** La montaña excavable a `n` espacios de alguno de los `portals`. */
export function awayFrom(portals: readonly string[], n: number, map: GameMap): string[] {
  const board = new Set(map.cells.map(key));
  return [...board].filter((id) => diggable(id, board, map) && portals.some((portal) => gap(portal, id) === n));
}
