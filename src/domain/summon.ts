import { FOUR_PLAYER_MAP, key, type GameMap } from './board';
import { COST_BALLS, type CostBall, type PokemonCard } from './cards';
import { neighbors } from './hex';
import { onOwnEgg } from './egg';
import type { Owner, Player, PlayerId } from './players';
import { fits, type Squad } from './squads';
import { trainerUnit, type TrainerId } from './characters';
import { combine } from './combine';
import { QUICK_MATCH } from './match';
import type { Unit } from './trainer';
import type { LootCard } from './loot';

/** Escuadrón invocado, en el hexágono que ocupa. */
/** Las dos formas de trabajar el terreno. Cómo se completan está por definir. */
export type Task = 'excavar' | 'derrumbar';

export interface PlacedSquad {
  /** En qué está trabajando; hasta terminarlo no puede moverse ni hacer otra cosa. */
  task?: Task;
  /** Tiempos que le faltan a ese trabajo. */
  work?: number;
  /** Ya usó su movimiento de este turno. */
  moved?: boolean;
  /** Ya usó su acción principal de este turno. */
  acted?: boolean;
  /** Casillas que ya caminó en este turno. */
  steps?: number;
  /** Recibió criaturas invocadas en este turno (en el E no se marca). */
  received?: boolean;
  /** En el E: no se mueve porque un escuadrón recién invocado ya lo hizo. */
  held?: boolean;
  /** En el E: las criaturas invocadas en él este turno. */
  newcomers?: readonly PokemonCard[];
  /** Trabado con un enemigo que frenó a su lado (o a cuyo lado frenó), mientras sigan juntos. */
  blocked?: boolean;
  /** «Escurridizo» activado este turno. */
  slither?: boolean;
  /** «Fear» activado: hasta el próximo turno de su dueño. */
  fear?: boolean;
  /** Psyduck sacó un 4: no se mueve este turno. */
  confused?: boolean;
  /** Ya tiró por Psyduck en este turno. */
  rolled?: boolean;
  owner: Owner;
  squad: Squad;
  /** Cada escuadrón lleva sus propios recursos. */
  balls?: Balls;
  /** Sus cartas de MT y bayas. */
  items?: readonly LootCard[];
  /** No es un escuadrón: un huevo solo, mientras pelea (ver `combat.ts`). */
  egg?: boolean;
  members: readonly PokemonCard[];
  /** El personaje, o James y Jessie si Giovanni se dividió. */
  trainers?: readonly TrainerId[];
}

/**
 * Qué figura eligió quien mira para ver cada escuadrón suyo en el mapa, por `faceKey`. Es una preferencia de la
 * sesión, no estado de la partida: online no se envía a los demás, que ven la figura de siempre.
 */
export type Faces = Readonly<Record<string, string>>;

export const faceKey = ({ owner, squad }: PlacedSquad) => `${owner}-${squad}`;

/**
 * El E y los escuadrones con Jessie o James se ven siempre como su personaje. No hay otros con entrenador, así que
 * alcanza con mirar si lo tienen.
 */
export const canChooseFace = (placed: PlacedSquad) => placed.squad !== 'E' && !placed.trainers?.length;

/** El Pokémon elegido para representar al escuadrón, mientras siga en él y el escuadrón admita elegir. */
export const faceOf = (placed: PlacedSquad, faces: Faces) =>
  canChooseFace(placed) ? placed.members.find((member) => member.name === faces[faceKey(placed)]) : undefined;

/** Hexágonos donde se puede invocar: `create` forma un escuadrón nuevo y `join` suma a uno propio. */
export interface Targets {
  create: readonly string[];
  join: readonly string[];
}

export type Balls = Record<CostBall, number>;

export const addBalls = (a: Partial<Balls> | undefined, b: Partial<Balls> | undefined): Balls =>
  Object.fromEntries(COST_BALLS.map((ball) => [ball, (a?.[ball] ?? 0) + (b?.[ball] ?? 0)])) as Balls;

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

/** Las balls ganadas por una carta van siempre al escuadrón E de su jugador. */
export function giveBall(player: PlayerId, ball: CostBall, placed: ReadonlyMap<string, PlacedSquad>, amount = 1) {
  const home = trainerSpot(player, placed);
  const summoner = placed.get(home)!;
  return new Map(placed).set(home, { ...summoner, balls: addBalls(summoner.balls, { pokeball: 0, superball: 0, ultraball: 0, [ball]: amount }) });
}

/** Hexágonos pegados al personaje del jugador. */
function aroundTrainer(player: PlayerId, placed: ReadonlyMap<string, PlacedSquad>): string[] {
  const [q, r] = trainerSpot(player, placed).split(',').map(Number) as [number, number];
  return neighbors({ q, r }).map(key);
}

/** Hexágonos vacíos junto al personaje: túnel sin criatura, personaje ni escuadrón, ni el huevo de otro. */
export function emptySpots(
  player: PlayerId,
  placed: ReadonlyMap<string, PlacedSquad>,
  map: GameMap = FOUR_PLAYER_MAP,
): string[] {
  return aroundTrainer(player, placed).filter(
    (id) => map.tunnels.has(id) && (!map.camps.has(id) || onOwnEgg(id, player, map)) && !placed.has(id),
  );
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
      return here?.owner === player && fits(unitsOf(here), card);
    }),
  };
}

/**
 * Pone la criatura en `spot`, la paga el E y gasta su acción. El escuadrón nuevo puede actuar enseguida; uno que ya
 * estaba conserva su acción. Si el E ya caminó, el que la recibe no se mueve; si no, puede moverse (o seguir,
 * con lo que le quede de movimiento). Invocar en el propio E no le impide moverse.
 */
export function summonInto(
  card: PokemonCard,
  spot: string,
  player: PlayerId,
  squad: Squad | undefined,
  placed: ReadonlyMap<string, PlacedSquad>,
  /** Lo que se cobra, si hay un descuento. */
  cost: PokemonCard['cost'] = card.cost,
): Map<string, PlacedSquad> {
  const home = trainerSpot(player, placed);
  const summoner = placed.get(home)!;
  const walked = !!summoner.moved || !!summoner.steps;
  const there = placed.get(spot);
  const base: PlacedSquad = there ?? { owner: player, squad: squad!, members: [] };
  const { moved: _, ...rest } = base;
  const joined: PlacedSquad = { ...rest, members: [...base.members, card] };
  const spentAll = !!joined.steps && joined.steps >= combine(unitsOf(joined)).movement;
  const own = spot === home;
  const moved = own ? spentAll : walked || spentAll;
  const result = new Map(placed).set(spot, {
    ...joined,
    ...(moved && { moved }),
    ...(own ? { newcomers: [...(base.newcomers ?? []), card] } : { received: true }),
  });
  return result.set(home, {
    ...result.get(home)!,
    acted: true,
    ...(summoner.balls && { balls: pay(cost, summoner.balls) }),
  });
}

/** El turno nuevo devuelve movimientos y acciones; el bloqueo y lo que se estaba excavando siguen. */
export function newTurn(placed: ReadonlyMap<string, PlacedSquad>): Map<string, PlacedSquad> {
  return new Map(
    [...placed].map(([spot, { moved, acted, steps, received, held, newcomers, ...squad }]) => [spot, squad]),
  );
}

/**
 * Los escuadrones sin nada que les impida actuar, para las partidas sin restricciones: además de lo que devuelve
 * un turno nuevo, se ignoran el trabajo en curso y el bloqueo. Sirve para decidir qué se permite; en la partida
 * esos dos se conservan, así se siguen viendo en el mapa.
 */
export function unrestricted(placed: ReadonlyMap<string, PlacedSquad>): Map<string, PlacedSquad> {
  return new Map([...newTurn(placed)].map(([spot, { task, work, blocked, ...squad }]) => [spot, squad]));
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
