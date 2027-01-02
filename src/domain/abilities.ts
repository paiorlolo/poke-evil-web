/** Las cartas con «Habilidad»: qué aparece en el menú del escuadrón y qué hace cada una al usarse. */
import { key, type GameMap } from './board';
import type { PokemonCard } from './cards';
import { COST_BALLS, type CostBall } from './cards';
import { distance, neighbors } from './hex';
import { onOwnEgg } from './egg';
import type { PlayerId } from './players';
import { fitsTogether } from './squads';
import { threatened, walkable } from './move';
import { trainerSpot, trainersOf, unitsOf, type PlacedSquad } from './summon';
import { feared, isDarkrai, isMrMime, isOnix, isSalazzle } from './traits';

type Placed = ReadonlyMap<string, PlacedSquad>;

export type AbilityId = 'onix' | 'salazzle' | 'mrmime' | 'darkrai';

export interface AbilityEntry {
  /** Sin `id` no se puede activar: es pasiva o le faltan reglas. */
  id?: AbilityId;
  label: string;
  /** Por qué está apagada. */
  note?: string;
}

const PASSIVE: Record<string, string> = {
  Graveler: 'pasiva: rige al armar el escuadrón',
  Psyduck: 'pasiva: tira 1d4 al moverse',
  Charizard: 'pasiva: faltan bombas y hechizos',
  Zoroark: 'falta la captura',
  Arcanine: 'falta la captura',
  Golbat: 'falta definir «adjuntar»',
};

const hexOf = (id: string) => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};

/** «Atraer» de Onix: hasta dónde llega. */
export const PULL_RANGE = 2;

export interface PullTarget {
  spot: string;
  /** Posiciones, según `unitsOf`, de los que se pueden atraer. */
  members: readonly number[];
}

/** El escuadrón sin la carta `member`. */
const rest = (squad: PlacedSquad, member: PokemonCard): PlacedSquad => ({
  ...squad,
  members: squad.members.filter((other) => other !== member),
  ...(squad.newcomers && { newcomers: squad.newcomers.filter((other) => other !== member) }),
});

/** Hexágonos libres junto a Onix donde puede caer la figura `index` de `from`. */
export function pullSpots(onix: string, from: string, index: number, placed: Placed, map: GameMap): string[] {
  const source = placed.get(from)!;
  const unit = unitsOf(source)[index]!;
  return neighbors(hexOf(onix))
    .map(key)
    .filter(
      (id) =>
        !placed.has(id) &&
        (walkable(id, map) || (map.tunnels.has(id) && onOwnEgg(id, source.owner, map))) &&
        !feared(id, source.owner, [unit], placed),
    );
}

/**
 * Los Pokémon chicos y medianos, amigos o enemigos, que Onix alcanza. `freeSquad` dice si su dueño tiene un número
 * libre para el escuadrón nuevo que se formaría.
 */
export function pullTargets(onix: string, placed: Placed, map: GameMap, freeSquad: (owner: PlayerId) => boolean): PullTarget[] {
  return [...placed].flatMap(([spot, squad]) => {
    if (spot === onix || distance(hexOf(onix), hexOf(spot)) > PULL_RANGE) return [];
    const trainers = trainersOf(squad).length;
    const members = squad.members.flatMap((card, i) => {
      if (card.size !== 'chico' && card.size !== 'mediano') return [];
      const left = rest(squad, card);
      const alone = unitsOf(left).length === 0;
      // Los que quedan tienen que seguir siendo un escuadrón válido.
      if (!alone && !fitsTogether(unitsOf(left), [])) return [];
      if (!alone && squad.owner !== 'neutral' && !freeSquad(squad.owner)) return [];
      return pullSpots(onix, spot, trainers + i, placed, map).length > 0 ? [trainers + i] : [];
    });
    return members.length > 0 ? [{ spot, members }] : [];
  });
}

/** Lo que muestra el menú del escuadrón de `spot`, una entrada por cada carta con «Habilidad». */
export function abilitiesOf(spot: string, placed: Placed, map: GameMap, freeSquad: (owner: PlayerId) => boolean): AbilityEntry[] {
  const squad = placed.get(spot)!;
  const busy = squad.task ? 'está trabajando' : squad.acted ? 'acción usada' : undefined;
  return squad.members
    .filter((card) => card.ability?.timing.startsWith('Habilidad'))
    .map((card): AbilityEntry => {
      const named = /\((.+)\)/.exec(card.ability!.timing)?.[1];
      const label = named ? `${named} (${card.name})` : `Habilidad de ${card.name}`;
      const ready = (id: AbilityId, problem?: string): AbilityEntry =>
        busy || problem ? { label, note: busy ?? problem } : { id, label };
      if (isOnix(card)) return ready('onix', pullTargets(spot, placed, map, freeSquad).length ? undefined : 'nadie a quien atraer');
      if (isSalazzle(card)) return ready('salazzle', unitsOf(squad).every(isSalazzle) ? undefined : 'tiene que ir solo');
      if (isDarkrai(card)) return ready('darkrai');
      if (isMrMime(card)) {
        const home = trainerSpot(squad.owner as PlayerId, placed);
        return ready('mrmime', distance(hexOf(home), hexOf(spot)) <= 1 ? undefined : 'lejos del entrenador');
      }
      return { label, note: PASSIVE[card.name] ?? 'todavía sin efecto' };
    });
}

/** Gasta la acción principal. «Escurridizo» y «Fear» además dejan su efecto en el escuadrón. */
export function useAbility(spot: string, id: AbilityId, placed: Placed): Placed {
  const squad = placed.get(spot)!;
  return new Map(placed).set(spot, {
    ...squad,
    acted: true,
    ...(id === 'salazzle' && { slither: true }),
    ...(id === 'darkrai' && { fear: true }),
  });
}

/**
 * Onix trae la figura `index` de `from` a `to`. Si iba con otros forma el escuadrón `squad` de su dueño; si iba sola
 * es el mismo escuadrón en otro lado. Caer junto a un enemigo traba a los dos, como al caminar.
 */
export function pull(onix: string, from: string, index: number, to: string, squad: PlacedSquad['squad'], placed: Placed): Placed {
  const source = placed.get(from)!;
  const member = source.members[index - trainersOf(source).length]!;
  const left = rest(source, member);
  const alone = unitsOf(left).length === 0;
  const { task: _, work: __, blocked: ___, ...whole } = source;
  const arrived: PlacedSquad = alone ? whole : { owner: source.owner, squad, members: [member], trainers: [] };
  const result = new Map(placed);
  if (alone) result.delete(from);
  else result.set(from, left);
  result.set(to, arrived);
  if (threatened(to, arrived.owner, result)) {
    result.set(to, { ...arrived, blocked: true });
    for (const id of neighbors(hexOf(to)).map(key)) {
      const foe = result.get(id);
      if (foe && foe.owner !== arrived.owner) result.set(id, { ...foe, blocked: true });
    }
  }
  result.set(onix, { ...result.get(onix)!, acted: true });
  return result;
}

/** «Chismes y Trastos»: las formas de pagar un recurso menos. */
export function discounts(cost: PokemonCard['cost']): { ball: CostBall; cost: PokemonCard['cost'] }[] {
  return COST_BALLS.filter((ball) => cost[ball]).map((ball) => ({ ball, cost: { ...cost, [ball]: cost[ball]! - 1 } }));
}

/**
 * Al empezar el turno de `next` se apaga lo que dura un turno; el «Fear» de sus escuadrones dura hasta acá, así
 * cubre los turnos de los demás.
 */
export function endAbilities(placed: Placed, next: PlayerId): Map<string, PlacedSquad> {
  return new Map(
    [...placed].map(([spot, { slither, confused, rolled, fear, ...squad }]) => [
      spot,
      { ...squad, ...(fear && squad.owner !== next && { fear }) },
    ]),
  );
}
