import { FOUR_PLAYER_MAP, key, type GameMap } from './board';
import { COST_BALLS, type CostBall, type PokemonCard } from './cards';
import { neighbors } from './hex';
import type { Player, PlayerId } from './players';
import { fits, type Squad } from './squads';
import { trainerUnit, type TrainerId } from './characters';
import { QUICK_MATCH } from './match';
import type { Unit } from './trainer';

/** Escuadrón invocado, en el hexágono que ocupa. */
/** Las dos formas de trabajar el terreno. Cómo se completan está por definir. */
export type Task = 'excavar' | 'derrumbar';

export interface PlacedSquad {
  /** En qué está trabajando; se pierde si se mueve. */
  task?: Task;
  owner: PlayerId;
  squad: Squad;
  members: readonly PokemonCard[];
  /** El personaje, o James y Jessie si Giovanni se dividió. */
  trainers?: readonly TrainerId[];
}

/** Hexágonos donde se puede invocar: `create` forma un escuadrón nuevo y `join` suma a uno propio. */
export interface Targets {
  create: readonly string[];
  join: readonly string[];
}

type Balls = Record<CostBall, number>;

export function canAfford(cost: PokemonCard['cost'], resources: Balls): boolean {
  return COST_BALLS.every((ball) => resources[ball] >= (cost[ball] ?? 0));
}

export function pay(cost: PokemonCard['cost'], resources: Balls): Balls {
  return Object.fromEntries(COST_BALLS.map((ball) => [ball, resources[ball] - (cost[ball] ?? 0)])) as Balls;
}

/** Los entrenadores de un escuadrón; sin indicarlos, el E tiene a su personaje. */
export function trainersOf({ squad, trainers }: PlacedSquad): readonly TrainerId[] {
  return trainers ?? (squad === 'E' ? ['brock'] : []);
}

/** Las figuras de un escuadrón: sus entrenadores (que no figuran en `members`) y sus Pokémon. */
export function unitsOf(placed: PlacedSquad): readonly Unit[] {
  return [...trainersOf(placed).map(trainerUnit), ...placed.members];
}

/** Al empezar solo está en el mapa el E de cada jugador: su personaje, junto a la fogata. */
export function initialSquads(
  players: readonly Pick<Player, 'id' | 'character'>[] = QUICK_MATCH.players,
  map: GameMap = FOUR_PLAYER_MAP,
): Map<string, PlacedSquad> {
  return new Map(
    [...map.trainers].flatMap(([spot, seat]): [string, PlacedSquad][] => {
      const player = players.find(({ id }) => id === seat);
      return player ? [[spot, { owner: seat, squad: 'E', members: [], trainers: [player.character] }]] : [];
    }),
  );
}

/** Hexágono del personaje del jugador. */
export function trainerSpot(player: PlayerId, placed: ReadonlyMap<string, PlacedSquad>): string {
  return [...placed].find(([, here]) => here.owner === player && here.squad === 'E')![0];
}

/** Hexágonos pegados al personaje del jugador. */
function aroundTrainer(player: PlayerId, placed: ReadonlyMap<string, PlacedSquad>): string[] {
  const [q, r] = trainerSpot(player, placed).split(',').map(Number) as [number, number];
  return neighbors({ q, r }).map(key);
}

/** Hexágonos vacíos junto al personaje: túnel sin criatura, personaje, campamento ni escuadrón. */
export function emptySpots(
  player: PlayerId,
  placed: ReadonlyMap<string, PlacedSquad>,
  map: GameMap = FOUR_PLAYER_MAP,
): string[] {
  return aroundTrainer(player, placed).filter((id) => map.tunnels.has(id) && !map.camps.has(id) && !placed.has(id));
}

export function summonTargets(
  card: PokemonCard,
  player: PlayerId,
  placed: ReadonlyMap<string, PlacedSquad>,
  /** El que se crearía, o `undefined` si están todos en juego. */
  squad: Squad | undefined,
  map: GameMap = FOUR_PLAYER_MAP,
): Targets {
  return {
    create: squad ? emptySpots(player, placed, map) : [],
    join: [trainerSpot(player, placed), ...aroundTrainer(player, placed)].filter((id) => {
      const here = placed.get(id);
      return here?.owner === player && fits(unitsOf(here).map((unit) => unit.size), card.size);
    }),
  };
}

/** Por qué no se puede invocar la carta, o `null` si se cumplen todos los requisitos. */
export function summonProblem(
  card: PokemonCard,
  resources: Balls,
  targets: Targets,
  squad: Squad | undefined,
): string | null {
  if (!canAfford(card.cost, resources)) return 'No tenés los recursos';
  if (targets.create.length + targets.join.length > 0) return null;
  return squad ? 'No hay lugar junto a tu personaje' : 'No tenés un escuadrón libre';
}
