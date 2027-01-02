/** Lo que queda en el suelo: balls y, de un escuadrón derrotado, sus cartas de MT y bayas. */
import { COST_BALLS, type CostBall } from './cards';
import { addBalls, type Balls } from './summon';

/** MTs y bayas todavía no tienen carta ni reglas: de momento son solo un nombre. */
export interface LootCard {
  kind: 'mt' | 'baya';
  name: string;
}

export interface Pile {
  balls: Balls;
  cards: readonly LootCard[];
  /** La letra de su marca en el mapa; solo si tiene cartas. */
  letter?: string;
}

export type Floor = ReadonlyMap<string, Pile>;

export const ballCount = (balls: Partial<Balls> | undefined) =>
  COST_BALLS.reduce((total, ball) => total + (balls?.[ball] ?? 0), 0);

/** La primera letra que no esté en uso en el mapa. */
function freeLetter(floor: Floor): string {
  const used = new Set([...floor.values()].map((pile) => pile.letter));
  let i = 0;
  while (used.has(String.fromCharCode(65 + i))) i++;
  return String.fromCharCode(65 + i);
}

/** Deja en `spot` lo que se le cae a un escuadrón, junto con lo que ya hubiera. */
export function drop(floor: Floor, spot: string, balls: Partial<Balls> | undefined, cards: readonly LootCard[] = []): Floor {
  if (ballCount(balls) === 0 && cards.length === 0) return floor;
  const there = floor.get(spot);
  const all = [...(there?.cards ?? []), ...cards];
  const letter = there?.letter ?? (all.length ? freeLetter(floor) : undefined);
  return new Map(floor).set(spot, { balls: addBalls(there?.balls, balls), cards: all, ...(letter && { letter }) });
}

/** Lo que se elige de un montón: tipos de ball (enteros) y cartas por posición. */
export interface Choice {
  balls: readonly CostBall[];
  cards: readonly number[];
}

/** Saca del montón de `spot` lo elegido. Sin nada se borra; sin cartas pierde la letra y quedan las balls. */
export function take(floor: Floor, spot: string, choice: Choice): { floor: Floor; balls: Balls; cards: LootCard[] } {
  const pile = floor.get(spot)!;
  const balls = addBalls(undefined, Object.fromEntries(choice.balls.map((ball) => [ball, pile.balls[ball]])));
  const cards = pile.cards.filter((_, i) => choice.cards.includes(i));
  const rest = pile.cards.filter((_, i) => !choice.cards.includes(i));
  const left = addBalls(undefined, Object.fromEntries(COST_BALLS.map((ball) => [ball, choice.balls.includes(ball) ? 0 : pile.balls[ball]])));
  const result = new Map(floor);
  if (ballCount(left) === 0 && rest.length === 0) result.delete(spot);
  else result.set(spot, { balls: left, cards: rest, ...(rest.length > 0 && { letter: pile.letter }) });
  return { floor: result, balls, cards };
}
