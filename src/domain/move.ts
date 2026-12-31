import { ROCKET, trainerUnit } from './characters';
import { FOUR_PLAYER_MAP, key, type GameMap } from './board';
import { combine } from './combine';
import { distance, neighbors, type Hex } from './hex';
import { fits, fitsTogether, type Squad } from './squads';
import { unitsOf, type PlacedSquad, type Targets, type Task, trainersOf } from './summon';

type Placed = ReadonlyMap<string, PlacedSquad>;

const hexOf = (id: string): Hex => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};

/** Las fogatas, los lagos y la montaña no se pisan. */
export const walkable = (id: string, map: GameMap = FOUR_PLAYER_MAP) =>
  map.tunnels.has(id) && !map.camps.has(id) && !map.lakes.has(id);

/** Hace falta poder de excavación, del conjunto, para excavar o derrumbar. */
export const canDig = (squad: PlacedSquad) => (combine(unitsOf(squad)).dig ?? 0) > 0;

/**
 * Excavar pide montaña al lado (que no sea la roca indestructible); derrumbar, espacio excavado al lado.
 * Lagos, fogatas y lo que cae fuera del tablero no cuentan.
 */
export function availableTasks(from: string, placed: Placed, map: GameMap = FOUR_PLAYER_MAP): Task[] {
  if (!canDig(placed.get(from)!)) return [];
  const board = new Set(map.cells.map(key));
  const around = neighbors(hexOf(from))
    .map(key)
    .filter((id) => board.has(id) && !map.lakes.has(id) && !map.camps.has(id));
  const tasks: Task[] = [];
  if (around.some((id) => !map.tunnels.has(id) && !map.bedrock.has(id))) tasks.push('excavar');
  if (around.some((id) => map.tunnels.has(id))) tasks.push('derrumbar');
  return tasks;
}

/** Un escuadrón se mueve como su integrante más lento. */
export const movementOf = (squad: PlacedSquad) => combine(unitsOf(squad)).movement;

/**
 * Si el escuadrón de `from` puede pisar `id`, sea para atravesarlo o para terminar ahí: nunca uno ajeno,
 * y uno propio solo si los dos juntos caben en un escuadrón.
 */
export function canEnter(from: string, id: string, placed: Placed, map: GameMap = FOUR_PLAYER_MAP): boolean {
  const mover = placed.get(from)!;
  if (id === from) return true;
  if (!walkable(id, map)) return false;
  const there = placed.get(id);
  if (!there) return true;
  const sizes = (squad: PlacedSquad) => unitsOf(squad).map((unit) => unit.size);
  return there.owner === mover.owner && fitsTogether(sizes(mover), sizes(there));
}

/** La ruta más corta a cada hexágono al alcance del escuadrón de `from`, con ambas puntas. */
export function reachable(
  from: string,
  placed: Placed,
  map: GameMap = FOUR_PLAYER_MAP,
): ReadonlyMap<string, readonly string[]> {
  const steps = movementOf(placed.get(from)!);
  const paths = new Map<string, readonly string[]>([[from, [from]]]);
  let frontier = [from];
  for (let step = 0; step < steps; step++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const neighbor of neighbors(hexOf(id)).map(key)) {
        if (paths.has(neighbor) || !canEnter(from, neighbor, placed, map)) continue;
        paths.set(neighbor, [...paths.get(id)!, neighbor]);
        next.push(neighbor);
      }
    }
    frontier = next;
  }
  return paths;
}

/**
 * La ruta que se dibuja al pasar por `to`: sigue al puntero mientras alcance el movimiento, se recorta si
 * vuelve sobre sus pasos y, si no, toma la más corta.
 */
export function extendPath(
  path: readonly string[],
  to: string,
  from: string,
  placed: Placed,
  map: GameMap = FOUR_PLAYER_MAP,
): readonly string[] {
  const shortest = reachable(from, placed, map).get(to);
  if (!shortest) return path;
  const at = path.indexOf(to);
  if (at >= 0) return path.slice(0, at + 1);
  const end = path[path.length - 1];
  const adjacent = end !== undefined && neighbors(hexOf(end)).map(key).includes(to);
  if (path[0] === from && adjacent && path.length <= movementOf(placed.get(from)!)) return [...path, to];
  return shortest;
}

/**
 * Lleva el escuadrón de `from` a `to`. Si ahí hay uno propio se juntan: queda el número del que estaba,
 * salvo que alguno sea el E, y `freed` es el número que vuelve a estar libre.
 */
export function moveSquad(from: string, to: string, placed: Placed): { placed: Placed; freed?: Squad } {
  // Moverse interrumpe lo que estuviera haciendo; lo del que se queda quieto sigue.
  const { task: _, ...mover } = placed.get(from)!;
  const there = placed.get(to);
  const result = new Map(placed);
  result.delete(from);
  if (!there) return { placed: result.set(to, mover) };

  const [kept, freed] = mover.squad === 'E' ? [mover.squad, there.squad] : [there.squad, mover.squad];
  // Los entrenadores viajan con su escuadrón.
  const trainers = [...trainersOf(there), ...trainersOf(mover)];
  result.set(to, { ...there, trainers, squad: kept, members: [...there.members, ...mover.members] });
  return { placed: result, freed };
}

/**
 * A dónde puede ir la figura `index` (según `unitsOf`) al separarse: una casilla adyacente vacía, que forma
 * un escuadrón nuevo, o un escuadrón propio adyacente donde quepa. El E no se queda sin entrenador.
 */
export function splitTargets(
  from: string,
  index: number,
  placed: Placed,
  map: GameMap = FOUR_PLAYER_MAP,
): Targets {
  const source = placed.get(from)!;
  const trainers = trainersOf(source).length;
  if (source.squad === 'E' && trainers === 1 && index === 0) return { create: [], join: [] };
  const { size } = unitsOf(source)[index]!;
  const around = neighbors(hexOf(from)).map(key);
  return {
    create: around.filter((id) => walkable(id, map) && !placed.has(id)),
    join: around.filter((id) => {
      const there = placed.get(id);
      return there?.owner === source.owner && fits(unitsOf(there).map((unit) => unit.size), size);
    }),
  };
}

/** Si alguna figura del escuadrón tiene a dónde ir. */
export const canSplit = (from: string, placed: Placed, map: GameMap = FOUR_PLAYER_MAP) =>
  unitsOf(placed.get(from)!).some((_, index) => {
    const { create, join } = splitTargets(from, index, placed, map);
    return create.length + join.length > 0;
  });

/** Pasa la figura `index` a `to`; si está vacío forma ahí el escuadrón `squad`. */
export function splitSquad(from: string, index: number, to: string, squad: Squad, placed: Placed): Placed {
  const source = placed.get(from)!;
  const trainers = trainersOf(source);
  const trainer = trainers[index];
  const member = source.members[index - trainers.length];
  const there = placed.get(to) ?? { owner: source.owner, squad, members: [] };
  return new Map(placed)
    .set(from, {
      ...source,
      trainers: trainers.filter((_, i) => i !== index),
      members: source.members.filter((other) => other !== member),
    })
    .set(to, {
      ...there,
      trainers: trainer ? [...trainersOf(there), trainer] : trainersOf(there),
      members: member ? [...there.members, member] : there.members,
    });
}

/** Si Giovanni está en el escuadrón y, sin él, caben James y Jessie. */
export function canDivide(spot: string, placed: Placed): boolean {
  const source = placed.get(spot)!;
  const trainers = trainersOf(source);
  if (!trainers.includes('giovanni')) return false;
  const others = unitsOf({ ...source, trainers: trainers.filter((id) => id !== 'giovanni') });
  return fitsTogether(others.map((unit) => unit.size), ROCKET.map((id) => trainerUnit(id).size));
}

/** Giovanni deja el escuadrón y en su lugar quedan James y Jessie; no hay vuelta atrás. */
export function divide(spot: string, placed: Placed): Placed {
  const source = placed.get(spot)!;
  const trainers = trainersOf(source).flatMap((id) => (id === 'giovanni' ? ROCKET : [id]));
  return new Map(placed).set(spot, { ...source, trainers });
}

/** Hasta dónde se teletransporta Koga, en línea recta: la montaña no lo frena. */
export const TELEPORT_RANGE = 5;

export const canTeleport = (squad: PlacedSquad) => trainersOf(squad).includes('koga');

/**
 * Dónde puede materializarse el escuadrón de `from`: un espacio excavado y vacío (`create`), o uno propio
 * donde quepan los dos (`join`).
 */
export function teleportTargets(from: string, placed: Placed, map: GameMap = FOUR_PLAYER_MAP): Targets {
  const mover = placed.get(from)!;
  const sizes = (squad: PlacedSquad) => unitsOf(squad).map((unit) => unit.size);
  const inRange = map.cells.map(key).filter((id) => {
    const away = distance(hexOf(from), hexOf(id));
    return away > 0 && away <= TELEPORT_RANGE && walkable(id, map);
  });
  return {
    create: inRange.filter((id) => !placed.has(id)),
    join: inRange.filter((id) => {
      const there = placed.get(id);
      return there?.owner === mover.owner && fitsTogether(sizes(mover), sizes(there));
    }),
  };
}
