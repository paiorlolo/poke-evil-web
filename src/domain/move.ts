import { onOwnEgg } from './egg';
import { ROCKET, trainerUnit } from './characters';
import { FOUR_PLAYER_MAP, key, type GameMap } from './board';
import { combine } from './combine';
import { distance, neighbors, type Hex } from './hex';
import { fits, fitsTogether, type Squad } from './squads';
import { canBurrow, feared, isConfused, isRock } from './traits';
import { addBalls, unitsOf, type PlacedSquad, type Targets, type Task, trainersOf } from './summon';

type Placed = ReadonlyMap<string, PlacedSquad>;

const hexOf = (id: string): Hex => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};

/** Dónde se puede quedar un escuadrón: ni montaña, ni fogatas, ni portales de aparición. */
export const walkable = (id: string, map: GameMap = FOUR_PLAYER_MAP) =>
  map.tunnels.has(id) && !map.camps.has(id) && !map.portals.has(id);

/** Además, cada uno puede pararse sobre su propio huevo. */
const standable = (id: string, owner: PlacedSquad['owner'], map: GameMap) =>
  walkable(id, map) || (map.tunnels.has(id) && onOwnEgg(id, owner, map));

/** Si junto a `id` hay un escuadrón que no es de `owner`: otro jugador o, más adelante, uno errante. */
export const threatened = (id: string, owner: PlacedSquad['owner'], placed: Placed) =>
  neighbors(hexOf(id)).some((hex) => {
    const there = placed.get(key(hex));
    return there !== undefined && there.owner !== owner;
  });

/** Trabado en combate: frenó junto a un enemigo y todavía lo tiene al lado. */
export function isBlocked(spot: string, placed: Placed): boolean {
  const squad = placed.get(spot);
  return !!squad?.blocked && threatened(spot, squad.owner, placed);
}

/** Cada par de enemigos trabados entre sí, una sola vez. */
export function combatPairs(placed: Placed): (readonly [string, string])[] {
  return [...placed.keys()]
    .filter((spot) => isBlocked(spot, placed))
    .flatMap((spot) =>
      neighbors(hexOf(spot))
        .map(key)
        .filter((other) => spot < other && isBlocked(other, placed) && placed.get(other)!.owner !== placed.get(spot)!.owner)
        .map((other) => [spot, other] as const),
    );
}

/** Lo ya gastado cuando dos grupos se mezclan: quien recibe figuras hereda lo que habían usado. */
const spentBy = (a: Partial<PlacedSquad>, b: Partial<PlacedSquad>) => ({
  ...((a.moved || b.moved) && { moved: true }),
  ...((a.acted || b.acted) && { acted: true }),
  ...((a.blocked || b.blocked) && { blocked: true }),
  ...((a.received || b.received) && { received: true }),
  ...((a.held || b.held) && { held: true }),
  ...((a.slither || b.slither) && { slither: true }),
  ...((a.fear || b.fear) && { fear: true }),
  ...((a.confused || b.confused) && { confused: true }),
  ...((a.rolled || b.rolled) && { rolled: true }),
  ...((a.steps || b.steps) && { steps: Math.max(a.steps ?? 0, b.steps ?? 0) }),
  ...((a.newcomers || b.newcomers) && { newcomers: [...(a.newcomers ?? []), ...(b.newcomers ?? [])] }),
});

/** Hace falta poder de excavación, del conjunto, para excavar o derrumbar. */
export const canDig = (squad: PlacedSquad) => (combine(unitsOf(squad)).dig ?? 0) > 0;

/**
 * Excavar pide montaña al lado (que no sea la roca indestructible); derrumbar, espacio excavado al lado.
 * Portales, fogatas y lo que cae fuera del tablero no cuentan.
 */
export function availableTasks(from: string, placed: Placed, map: GameMap = FOUR_PLAYER_MAP): Task[] {
  if (!canDig(placed.get(from)!)) return [];
  const board = new Set(map.cells.map(key));
  const around = neighbors(hexOf(from))
    .map(key)
    .filter((id) => board.has(id) && !map.portals.has(id) && !map.camps.has(id));
  const tasks: Task[] = [];
  if (around.some((id) => !map.tunnels.has(id) && !map.bedrock.has(id))) tasks.push('excavar');
  if (around.some((id) => map.tunnels.has(id))) tasks.push('derrumbar');
  return tasks;
}

/** Un escuadrón se mueve como su integrante más lento. */
export const movementOf = (squad: PlacedSquad) => combine(unitsOf(squad)).movement;

/** Lo que le queda por caminar en este turno. */
export const remainingMovement = (squad: PlacedSquad) => Math.max(0, movementOf(squad) - (squad.steps ?? 0));

/**
 * Si el escuadrón de `from` puede pisar `id`, sea para atravesarlo o para terminar ahí: nunca uno ajeno,
 * y uno propio solo si los dos juntos caben en un escuadrón.
 */
export function canEnter(from: string, id: string, placed: Placed, map: GameMap = FOUR_PLAYER_MAP): boolean {
  const mover = placed.get(from)!;
  if (id === from) return true;
  if (feared(id, mover.owner, unitsOf(mover), placed)) return false;
  // Por un portal se puede pasar, aunque no terminar ahí (ver `canStop`); ocupado por un neutral, no.
  if (map.portals.has(id)) return !placed.has(id);
  if (!standable(id, mover.owner, map)) return false;
  const there = placed.get(id);
  if (!there) return true;
  return there.owner === mover.owner && fitsTogether(unitsOf(mover), unitsOf(there));
}

/** Ya no le queda nada en el turno: usó la acción y no puede caminar más. */
export function isDone(spot: string, placed: Placed): boolean {
  const squad = placed.get(spot)!;
  return !!squad.acted && (!!squad.task || !!squad.moved || !!squad.held || remainingMovement(squad) === 0 || isBlocked(spot, placed));
}

/** Si un movimiento puede terminar en `id`, de los que `reachable` alcanza. */
export const canStop = (id: string, map: GameMap = FOUR_PLAYER_MAP) => !map.portals.has(id);

/**
 * La ruta más corta a cada hexágono al alcance del escuadrón de `from`, con ambas puntas. Incluye los
 * portales que se atraviesan. Al quedar junto a un enemigo no se sigue avanzando.
 */
export function reachable(
  from: string,
  placed: Placed,
  map: GameMap = FOUR_PLAYER_MAP,
): ReadonlyMap<string, readonly string[]> {
  const mover = placed.get(from)!;
  const steps = mover.task || mover.moved || mover.held || isConfused(mover) || isBlocked(from, placed) ? 0 : remainingMovement(mover);
  const paths = new Map<string, readonly string[]>([[from, [from]]]);
  // Por la montaña se va de a un paso por turno: entrar, salir o seguir adentro ocupa todo el movimiento.
  const inRock = isRock(from, map);
  if (canBurrow(mover) && steps > 0 && !mover.steps) {
    for (const id of neighbors(hexOf(from)).map(key)) {
      const passable = isRock(id, map) ? !placed.has(id) && !feared(id, mover.owner, unitsOf(mover), placed) : inRock && canEnter(from, id, placed, map);
      if (passable) paths.set(id, [from, id]);
    }
  }
  if (inRock) return paths;
  let frontier = [from];
  for (let step = 0; step < steps; step++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const neighbor of neighbors(hexOf(id)).map(key)) {
        if (paths.has(neighbor) || !canEnter(from, neighbor, placed, map)) continue;
        const stops = threatened(neighbor, mover.owner, placed);
        // Un portal junto a un enemigo no se puede usar: habría que frenar encima.
        if (stops && !canStop(neighbor, map)) continue;
        paths.set(neighbor, [...paths.get(id)!, neighbor]);
        if (!stops) next.push(neighbor);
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
  if (isRock(from, map) || isRock(to, map)) return shortest;
  const at = path.indexOf(to);
  if (at >= 0) return path.slice(0, at + 1);
  const end = path[path.length - 1];
  const adjacent = end !== undefined && neighbors(hexOf(end)).map(key).includes(to);
  const halted = end !== undefined && end !== from && threatened(end, placed.get(from)!.owner, placed);
  if (path[0] === from && adjacent && !halted && path.length <= remainingMovement(placed.get(from)!)) return [...path, to];
  return shortest;
}

/**
 * Lleva el escuadrón de `from` a `to`. Si ahí hay uno propio se juntan: queda el número del que estaba,
 * salvo que alguno sea el E, y `freed` es el número que vuelve a estar libre.
 */
export function moveSquad(from: string, to: string, placed: Placed): { placed: Placed; freed?: Squad } {
  // Moverse interrumpe lo que estuviera haciendo; lo del que se queda quieto sigue.
  const { task: _, work: __, ...mover } = placed.get(from)!;
  const there = placed.get(to);
  const result = new Map(placed);
  result.delete(from);
  if (!there) return { placed: result.set(to, mover) };

  const [kept, freed] = mover.squad === 'E' ? [mover.squad, there.squad] : [there.squad, mover.squad];
  // Los entrenadores viajan con su escuadrón.
  const trainers = [...trainersOf(there), ...trainersOf(mover)];
  // Al juntarse, también juntan sus recursos; al separarse se quedan en el escuadrón de origen.
  const balls = (there.balls || mover.balls) && { balls: addBalls(there.balls, mover.balls) };
  const items = (there.items || mover.items) && { items: [...(there.items ?? []), ...(mover.items ?? [])] };
  result.set(to, { ...there, ...spentBy(there, mover), ...balls, ...items, trainers, squad: kept, members: [...there.members, ...mover.members] });
  return { placed: result, freed };
}

/** Los escuadrones ajenos pegados a `id`. */
const foesOf = (id: string, owner: PlacedSquad['owner'], placed: Placed) =>
  neighbors(hexOf(id))
    .map(key)
    .filter((other) => placed.has(other) && placed.get(other)!.owner !== owner);

/**
 * Los combates que `player` tiene que iniciar al empezar su turno: sus escuadrones pegados a un enemigo, hayan
 * llegado caminando o no, y contra quién.
 */
export function forcedCombats(player: PlacedSquad['owner'], placed: Placed) {
  return [...placed]
    .filter(([spot, squad]) => squad.owner === player && threatened(spot, player, placed))
    .map(([spot, squad]) => ({ spot, squad, foes: foesOf(spot, player, placed).map((id) => placed.get(id)!) }));
}

/**
 * Un movimiento a pie de `steps` casillas: como `moveSquad`, y además gasta el movimiento. Si termina junto a
 * enemigos, traba al que llega y a ellos. Entre el E y los recién invocados solo camina uno de los dos.
 */
export function walkSquad(
  from: string,
  to: string,
  steps: number,
  placed: Placed,
  map: GameMap = FOUR_PLAYER_MAP,
): { placed: Placed; freed?: Squad } {
  const mover = placed.get(from)!;
  const buried = isRock(from, map) || isRock(to, map);
  const result = moveSquad(from, to, placed);
  const { blocked: _, ...arrived } = result.placed.get(to)!;
  const foes = foesOf(to, arrived.owner, result.placed);
  const after = new Map(result.placed).set(to, {
    ...arrived,
    moved: true,
    steps: buried ? movementOf(arrived) : (mover.steps ?? 0) + steps,
    ...(foes.length > 0 && { blocked: true }),
  });
  for (const id of foes) after.set(id, { ...after.get(id)!, blocked: true });
  for (const [spot, squad] of after) {
    if (spot === to || squad.owner !== mover.owner) continue;
    if (mover.squad === 'E' && squad.received) after.set(spot, { ...squad, moved: true });
    if (mover.squad !== 'E' && mover.received && squad.squad === 'E') after.set(spot, { ...squad, held: true });
  }
  return { ...result, placed: after };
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
  // Si el E camina, lo que invocó en él este turno no se puede separar.
  const newcomer = source.newcomers?.includes(source.members[index - trainers]!);
  if (newcomer && (source.moved || source.steps)) return { create: [], join: [] };
  // Excavando: nadie sale si ya trabajó este turno, y se queda al menos uno que sepa excavar.
  if (source.task && (source.acted || !canDig(without(source, index)))) return { create: [], join: [] };
  // Los que se quedan tienen que seguir entrando (Lilligant o Graveler pueden estar sosteniendo al resto).
  if (!fitsTogether(unitsOf(without(source, index)), [])) return { create: [], join: [] };
  const unit = unitsOf(source)[index]!;
  const barred = (id: string) => feared(id, source.owner, [unit], placed);
  const around = neighbors(hexOf(from)).map(key);
  return {
    create: around.filter((id) => standable(id, source.owner, map) && !placed.has(id) && !barred(id)),
    join: around.filter((id) => {
      const there = placed.get(id);
      return there?.owner === source.owner && fits(unitsOf(there), unit) && !barred(id);
    }),
  };
}

/** Si alguna figura del escuadrón tiene a dónde ir. */
export const canSplit = (from: string, placed: Placed, map: GameMap = FOUR_PLAYER_MAP) =>
  unitsOf(placed.get(from)!).some((_, index) => {
    const { create, join } = splitTargets(from, index, placed, map);
    return create.length + join.length > 0;
  });

/** El escuadrón sin la figura `index` (según `unitsOf`). */
function without(squad: PlacedSquad, index: number): PlacedSquad {
  const trainers = trainersOf(squad);
  const member = squad.members[index - trainers.length];
  return {
    ...squad,
    trainers: trainers.filter((_, i) => i !== index),
    members: squad.members.filter((other) => other !== member),
  };
}

/** «Entrenar» ocupa todo el turno del E: pide no haber actuado ni caminado, y no estar excavando. */
export function canTrain(home: string, placed: Placed): boolean {
  const summoner = placed.get(home)!;
  return !summoner.acted && !summoner.task && !summoner.moved && !summoner.steps;
}

/** Lo que a un escuadrón todavía le queda por hacer en el turno. */
export interface Pending {
  squad: Squad;
  move: boolean;
  action: boolean;
}

/**
 * Los escuadrones de `player` que todavía pueden moverse o hacer su acción principal. Solo cuenta lo que de
 * verdad pueden hacer: excavar o derrumbar (o continuarlo), y el E además entrenar o invocar (`canInvoke`: tiene
 * en la mano algo que pueda pagar y poner).
 */
export function pendingSquads(
  player: PlacedSquad['owner'],
  placed: Placed,
  map: GameMap = FOUR_PLAYER_MAP,
  canInvoke = false,
  canUseAbility: (spot: string) => boolean = () => false,
): Pending[] {
  return [...placed].flatMap(([spot, squad]) => {
    if (squad.owner !== player) return [];
    const move = [...reachable(spot, placed, map).keys()].some((id) => id !== spot && canStop(id, map));
    const action =
      !squad.acted &&
      (canUseAbility(spot) ||
        availableTasks(spot, placed, map).some((task) => !squad.task || task === squad.task) ||
        (squad.squad === 'E' && (canTrain(spot, placed) || (canInvoke && !squad.task))));
    return move || action ? [{ squad: squad.squad, move, action }] : [];
  });
}

/** El E entrenó: gasta su acción y todo su movimiento. */
export function train(home: string, placed: Placed): Placed {
  const summoner = placed.get(home)!;
  return new Map(placed).set(home, { ...summoner, acted: true, moved: true, steps: movementOf(summoner) });
}

/**
 * Los Pokémon que el E de `home` puede soltar: los suyos y los de sus escuadrones adyacentes. Los starters no
 * son de ningún mazo, así que se quedan; excavando rigen las mismas trabas que para separar.
 */
export function releasable(home: string, placed: Placed) {
  const summoner = placed.get(home)!;
  if (summoner.task) return [];
  return [home, ...neighbors(hexOf(home)).map(key)].flatMap((spot) => {
    const squad = placed.get(spot);
    if (!squad || squad.owner !== summoner.owner) return [];
    const trainers = trainersOf(squad).length;
    return squad.members.flatMap((card, i) =>
      !card.deck ||
      !fitsTogether(unitsOf(without(squad, trainers + i)), []) ||
      (squad.task && (squad.acted || !canDig(without(squad, trainers + i))))
        ? []
        : [{ spot, index: trainers + i, card, squad: squad.squad }],
    );
  });
}

/**
 * Suelta la figura `index` (según `unitsOf`) de `spot`: el E de `home` cobra su coste. Si el escuadrón queda
 * vacío sale del mapa, sus balls pasan al E y `freed` es el número que vuelve a estar libre.
 */
export function release(home: string, spot: string, index: number, placed: Placed): { placed: Placed; freed?: Squad } {
  const source = placed.get(spot)!;
  const card = source.members[index - trainersOf(source).length]!;
  const rest = without(source, index);
  const empty = unitsOf(rest).length === 0;
  const result = new Map(placed).set(spot, {
    ...rest,
    ...(rest.newcomers && { newcomers: rest.newcomers.filter((other) => other !== card) }),
  });
  if (empty) result.delete(spot);
  const summoner = result.get(home)!;
  const refund = addBalls(card.cost, empty ? source.balls : undefined);
  const items = empty && source.items && { items: [...(summoner.items ?? []), ...source.items] };
  result.set(home, { ...summoner, ...items, balls: addBalls(summoner.balls, refund) });
  return { placed: result, ...(empty && { freed: source.squad }) };
}

/** Pasa la figura `index` a `to`; si está vacío forma ahí el escuadrón `squad`. */
export function splitSquad(from: string, index: number, to: string, squad: Squad, placed: Placed): Placed {
  const source = placed.get(from)!;
  const trainers = trainersOf(source);
  const trainer = trainers[index];
  const member = source.members[index - trainers.length];
  const there = placed.get(to) ?? { owner: source.owner, squad, members: [] };
  // Lo recién invocado en el E sale como recién invocado: no arrastra lo que el E ya gastó.
  const newcomer = !!member && !!source.newcomers?.includes(member);
  const { newcomers, ...rest } = source;
  const left = newcomers?.filter((other) => other !== member);
  return new Map(placed)
    .set(from, {
      ...rest,
      ...(left && { newcomers: left }),
      trainers: trainers.filter((_, i) => i !== index),
      members: source.members.filter((other) => other !== member),
    })
    .set(to, {
      ...there,
      ...(newcomer ? { received: true } : spentBy(there, rest)),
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
  return fitsTogether(others, ROCKET.map(trainerUnit));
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
  const inRange = map.cells.map(key).filter((id) => {
    const away = distance(hexOf(from), hexOf(id));
    return away > 0 && away <= TELEPORT_RANGE && standable(id, mover.owner, map) && !feared(id, mover.owner, unitsOf(mover), placed);
  });
  return {
    create: inRange.filter((id) => !placed.has(id)),
    join: inRange.filter((id) => {
      const there = placed.get(id);
      return there?.owner === mover.owner && fitsTogether(unitsOf(mover), unitsOf(there));
    }),
  };
}
