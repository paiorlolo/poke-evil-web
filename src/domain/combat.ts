/** Combate cuerpo a cuerpo: reglas en `md/GAME_VISION.md`. */
import { FOUR_PLAYER_MAP, key, type GameMap } from './board';
import type { Size, Stat } from './cards';
import { combine } from './combine';
import { DIE_SIDES, rollDie } from './dice';
import { eggCard, onOwnEgg } from './egg';
import { neighbors } from './hex';
import type { Owner, PlayerColor, PlayerId } from './players';
import { ballCount, type LootCard } from './loot';
import { addBalls, unitsOf, type Balls, type PlacedSquad } from './summon';
import type { Unit } from './trainer';

type Placed = ReadonlyMap<string, PlacedSquad>;

export type Side = 'ataque' | 'defensa';
export type Stats = Record<Stat, number>;

/** El orden circular de los atributos: con uno elegido, se compite además con sus dos vecinos. */
export const STAT_CYCLE: readonly Stat[] = ['atq', 'vit', 'defEsp', 'vel', 'def', 'atqEsp'];

export const STAT_NAME: Record<Stat, string> = {
  atq: 'ATQ',
  vit: 'VIT',
  defEsp: 'DEF ESP',
  vel: 'VEL',
  def: 'DEF',
  atqEsp: 'ATQ ESP',
};

export function statNeighbors(stat: Stat): [Stat, Stat] {
  const at = STAT_CYCLE.indexOf(stat);
  const size = STAT_CYCLE.length;
  return [STAT_CYCLE[(at + size - 1) % size]!, STAT_CYCLE[(at + 1) % size]!];
}

const around = (spot: string) => {
  const [q, r] = spot.split(',').map(Number) as [number, number];
  return neighbors({ q, r }).map(key);
};

/** Los escuadrones ajenos pegados a `spot`. */
export const foesOf = (spot: string, placed: Placed) =>
  around(spot).filter((other) => placed.has(other) && placed.get(other)!.owner !== placed.get(spot)!.owner);

/**
 * Quiénes pelean cuando `attacker` ataca a `defender`: a cada lado se suman los aliados pegados a la vez a los dos.
 * El primero de cada lista es el que ataca o el elegido como objetivo.
 */
export function fighters(attacker: string, defender: string, placed: Placed): Record<Side, string[]> {
  const shared = around(attacker).filter((spot) => around(defender).includes(spot));
  const side = (lead: string) => [
    lead,
    // Un huevo solo puede ser el objetivo, pero no refuerza a nadie.
    ...shared.filter((spot) => placed.get(spot)?.owner === placed.get(lead)!.owner && !placed.get(spot)!.egg),
  ];
  return { ataque: side(attacker), defensa: side(defender) };
}

/** El tablero para pelear: cada huevo sin escuadrón encima cuenta como un objetivo de su dueño. */
export function withEggs(placed: Placed, owners: readonly PlayerId[], map: GameMap = FOUR_PLAYER_MAP): Map<string, PlacedSquad> {
  const result = new Map(placed);
  for (const [spot, owner] of map.camps) {
    if (owners.includes(owner) && !result.has(spot)) result.set(spot, { owner, squad: '1', members: [], trainers: [], egg: true });
  }
  return result;
}

/** Las figuras de un lado, con el huevo de quien esté parado sobre el suyo. */
export function sideUnits(
  spots: readonly string[],
  placed: Placed,
  colorOf: (owner: PlayerId) => PlayerColor,
  map: GameMap = FOUR_PLAYER_MAP,
): Unit[] {
  return spots.flatMap((spot) => {
    const squad = placed.get(spot)!;
    const egg = onOwnEgg(spot, squad.owner, map) ? [eggCard(colorOf(squad.owner as PlayerId))] : [];
    return [...unitsOf(squad), ...egg];
  });
}

export const sideStats = (units: readonly Unit[]): Stats => combine(units).stats;

/** «Siempre ataca primero»: quien la tiene elige el primer atributo, ataque o defienda. */
export const strikesFirst = (units: readonly Unit[]) =>
  units.some((unit) => /^(siempre )?ataca primero/i.test(unit.ability?.text ?? ''));

/** Quién elige el primer atributo; el otro lado elige el segundo. */
export const firstChooser = (attack: readonly Unit[], defense: readonly Unit[]): Side =>
  strikesFirst(defense) && !strikesFirst(attack) ? 'defensa' : 'ataque';

/** Probabilidad de ganar una ronda con `mine` contra `theirs`: los empates se vuelven a tirar. */
export function roundOdds(mine: number, theirs: number): number {
  let won = 0;
  let lost = 0;
  for (let a = 1; a <= DIE_SIDES; a++) {
    for (let b = 1; b <= DIE_SIDES; b++) {
      if (mine + a > theirs + b) won++;
      else if (mine + a < theirs + b) lost++;
    }
  }
  return won / (won + lost);
}

/** Probabilidad de ganar el mejor de 3 si el atributo central es `first`. */
export function matchOdds(first: Stat, mine: Stats, theirs: Stats): number {
  const [a, b, c] = [first, ...statNeighbors(first)].map((stat) => roundOdds(mine[stat], theirs[stat])) as [number, number, number];
  return a * b + a * c + b * c - 2 * a * b * c;
}

const best = <T>(options: readonly T[], score: (option: T) => number) =>
  options.reduce((top, option) => (score(option) > score(top) ? option : top));

/** Lo que elige un neutral como primer atributo: el que más chances le da de ganar. */
export const bestFirst = (mine: Stats, theirs: Stats) => best(STAT_CYCLE, (stat) => matchOdds(stat, mine, theirs));

/** Como segundo, el vecino en el que es más probable que gane la ronda. */
export const bestSecond = (first: Stat, mine: Stats, theirs: Stats) =>
  best(statNeighbors(first), (stat) => roundOdds(mine[stat], theirs[stat]));

export interface Round {
  stat: Stat;
  dice: Record<Side, number>;
  total: Record<Side, number>;
  /** Sin ganador es empate: se vuelve a tirar en el mismo atributo. */
  winner?: Side;
}

export function playRound(stat: Stat, stats: Record<Side, Stats>, random: () => number = Math.random): Round {
  const dice = { ataque: rollDie(DIE_SIDES, random), defensa: rollDie(DIE_SIDES, random) };
  const total = { ataque: stats.ataque[stat] + dice.ataque, defensa: stats.defensa[stat] + dice.defensa };
  const winner = total.ataque > total.defensa ? 'ataque' : total.defensa > total.ataque ? 'defensa' : undefined;
  return { stat, dice, total, winner };
}

/** Quien ya ganó dos rondas, si alguien. */
export const matchWinner = (rounds: readonly Round[]) =>
  (['ataque', 'defensa'] as const).find((side) => rounds.filter((round) => round.winner === side).length >= 2);

const SIZE_XP: Record<Size, number> = { grande: 3, mediano: 2, chico: 1, infimo: 0.5 };

/** EXP por derrotar a `units`, que eran de `owner`: el triple si eran de un jugador. */
export const xpFor = (units: readonly Unit[], owner: Owner) =>
  units.reduce((total, unit) => total + SIZE_XP[unit.size] * (owner === 'neutral' ? 1 : 3), 0);

export interface Outcome {
  placed: Map<string, PlacedSquad>;
  /** `neutral` no gana nada. */
  winner: Owner;
  /** El escuadrón que recibe el botín. */
  receiver: string;
  /** Escuadrones que salen del mapa, incluidos los de un jugador eliminado. */
  removed: PlacedSquad[];
  xp: number;
  /** Balls de los derrotados que pasan en el acto al vencedor. */
  taken: number;
  /** Lo que se les cae a los derrotados, en el hexágono de cada uno. */
  drops: { spot: string; balls: Balls; cards: readonly LootCard[] }[];
  /** Una Superball por cada Pokémon derrotado. */
  bonus: number;
  /** Jugador que pierde la partida: cayó su E o su huevo. */
  eliminated?: PlayerId;
}

/** Aplica el resultado de un combate entre `sides` (ver `fighters`). */
export function resolveCombat(
  sides: Record<Side, readonly string[]>,
  won: Side,
  placed: Placed,
  map: GameMap = FOUR_PLAYER_MAP,
): Outcome {
  const winners = sides[won];
  const losers = sides[won === 'ataque' ? 'defensa' : 'ataque'];
  const fallen = losers.map((spot) => placed.get(spot)!);
  const winner = placed.get(winners[0]!)!.owner;
  const loser = fallen[0]!.owner;
  const out = loser !== 'neutral' && losers.some((spot) => placed.get(spot)!.squad === 'E' || onOwnEgg(spot, loser, map));

  const result = new Map(placed);
  losers.forEach((spot) => result.delete(spot));
  const removed = [...fallen];
  if (out) {
    for (const [spot, squad] of result) {
      if (squad.owner !== loser) continue;
      removed.push(squad);
      result.delete(spot);
    }
  }

  const player = winner !== 'neutral';
  const receiver = winners[0]!;
  const squad = result.get(receiver)!;
  // Los neutrales no juntan nada y un huevo solo no tiene dónde guardarlo.
  const collects = player && !squad.egg;
  // Cuerpo a cuerpo (hoy el único combate), las balls pasan al vencedor; las cartas caen al suelo.
  const drops = losers
    .map((spot, i) => ({ spot, balls: addBalls(collects ? undefined : fallen[i]!.balls, undefined), cards: fallen[i]!.items ?? [] }))
    .filter((pile) => ballCount(pile.balls) > 0 || pile.cards.length > 0);
  const loot = collects ? fallen.reduce((sum, loser) => addBalls(sum, loser.balls), addBalls(undefined, undefined)) : addBalls(undefined, undefined);
  const bonus = collects ? fallen.reduce((sum, loser) => sum + loser.members.length, 0) : 0;
  const taken = ballCount(loot);
  if (taken + bonus > 0) result.set(receiver, { ...squad, balls: addBalls(addBalls(squad.balls, loot), { superball: bonus }) });
  for (const [spot, there] of result) if (there.egg) result.delete(spot);

  return {
    placed: result,
    winner,
    receiver,
    removed,
    xp: player ? xpFor(fallen.flatMap(unitsOf), loser) : 0,
    taken,
    drops,
    bonus,
    ...(out && { eliminated: loser }),
  };
}
