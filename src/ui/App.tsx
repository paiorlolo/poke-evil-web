import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { FX_MS, type FxKind } from '../art/AbilityFx';
import { DUST_MS } from '../art/Dust';
import { DeckBrowser } from './DeckBrowser';
import { DiceRoller } from './DiceRoller';
import { CombatView, type Fighter } from './CombatView';
import { LootDialog } from './LootDialog';
import { ballCount, drop, take, type Choice } from '../domain/loot';
import { fighters, firstChooser, foesOf, resolveCombat, sideUnits, withEggs, type Side } from '../domain/combat';
import { WARP_MS } from '../art/Warp';
import { COST_BALLS, SAMPLE_DISCARDS, perDeck, type Deck, type PokemonCard } from '../domain/cards';
import { GUARDIAN_COLOR, NEUTRAL_COLOR, type PlayerId } from '../domain/players';
import { GUARDIANS } from '../domain/guardians';
import { distance } from '../domain/hex';
import { hexOf } from '../domain/excavationEffects';
import { deal } from '../domain/deal';
import { pickUp, spawn } from '../domain/spawn';
import { SpawnRoll } from './SpawnRoll';
import type { TimeAdvance } from '../domain/match';
import { draw } from '../domain/piles';
import { addEvents, drawCard, type EventCard } from '../domain/events';
import { EventCardView, EventQueue } from './EventCardView';
import { largest, nextSquad, type Squad, type SquadRef } from '../domain/squads';
import { availableTasks, canSplit, canStop, extendPath, isBlocked, moveSquad, walkSquad, remainingMovement, release, releasable, canTrain, train, reachable, splitSquad, splitTargets, canDivide, divide, canTeleport, teleportTargets, forcedCombats, pendingSquads, type Pending } from '../domain/move';
import { key, mapFor, portalNumbers } from '../domain/board';
import { neighbors } from '../domain/hex';
import { abilitiesOf, discounts, endAbilities, pull, pullSpots, pullTargets, useAbility, type AbilityId } from '../domain/abilities';
import { has, isConfused, isPsyduck } from '../domain/traits';
import { eggCard, onOwnEgg } from '../domain/egg';
import { placements, reshape, work, type Shape } from '../domain/excavation';
import { addNeutral, anywhere, awayFrom, march, nearestPortal, retreat, tileSpawn, twoAway, type TileSpawn } from '../domain/excavationEffects';
import { DiscardPicker } from './DiscardPicker';
import { drawReward, drawTile, EXCAVATION_CARDS, farthest, queuedEvent, shapeOf, type ExcavationCard, type TileCard } from '../domain/excavationDeck';
import { SPAWN_DECKS } from '../domain/spawn';
import { shuffle } from '../domain/piles';
import { rollDie } from '../domain/dice';
import { RewardRoll } from './RewardRoll';
import { initialSquads, trainerSpot, summonProblem, summonTargets, unitsOf, trainersOf, type PlacedSquad, type Targets, type Task, summonInto, newTurn, unrestricted, giveBall, addBalls, faceKey, type Balls, type Faces, canAfford } from '../domain/summon';
import { drawOptions, type TradeOffer } from '../domain/trade';
import { Card } from './Card';
import { HomeBoard } from '../art/HomeBoard';
import { figureOf } from '../art/Trainer';
import { trainerUnit } from '../domain/characters';
import { BoardViewport } from './BoardViewport';
import { DeckPicker, Decks } from './Decks';
import { BallIcon } from './Resources';
import { Flight, type FlightPath } from './Flight';
import { Hand } from './Hand';
import { PlayersPanel } from './PlayersPanel';
import { SquadDetail } from './SquadDetail';
import { usePlayers } from './players';
import { advance, timelineSteps } from '../domain/timeline';
import { Timeline } from './Timeline';
import { SquadMenu } from './SquadMenu';
import type { SquadStatuses } from './squadStatus';
import type { SquadBalls, SquadMembers } from './Squads';

/** Valores de muestra hasta que existan las reglas de recursos. */
const SAMPLE_COUNTS: Balls = { pokeball: 1, superball: 2, ultraball: 1 };

/** Lo que se le puede pedir a un escuadrón desde su menú. */
type Action = 'mover' | 'separar' | 'teletransportar' | Task;

/** El jugador 1 arranca con de sobra para probar invocaciones. */
const P1_COUNTS: Balls = { pokeball: 50, superball: 50, ultraball: 50 };

/** Escuadrones de muestra del segundo jugador en la partida sin restricciones, para probar el combate. */
const SAMPLE_RIVALS: readonly { squad: Squad; dq: number; dr: number; card: PokemonCard }[] = [
  { squad: '1', dq: -1, dr: -2, card: SAMPLE_DISCARDS.pokeball },
  { squad: '2', dq: 1, dr: -3, card: SAMPLE_DISCARDS.superball },
];

export function App({
  timeAdvance,
  free = false,
  opening = false,
}: {
  timeAdvance: TimeAdvance;
  free?: boolean;
  /** Empieza mostrando las tiradas de aparición. */
  opening?: boolean;
}) {
  const players = usePlayers();
  const ground = mapFor(players.length);
  /** Lo excavado cambia durante la partida. */
  const [tunnels, setTunnels] = useState(ground.tunnels);
  /** Portales abiertos al excavar, que se suman a los del mapa. */
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [browsing, setBrowsing] = useState(false);
  const [dicing, setDicing] = useState(false);
  const closeBrowser = useCallback(() => setBrowsing(false), []);
  const closeDice = useCallback(() => setDicing(false), []);
  /** Jugadores que perdieron la partida: salen de la ronda y desaparece su huevo. */
  const [eliminated, setEliminated] = useState<ReadonlySet<PlayerId>>(new Set<PlayerId>());
  const map = useMemo(
    () => ({
      ...ground,
      tunnels,
      opened,
      portals: new Set([...ground.portals, ...opened]),
      camps: new Map([...ground.camps].filter(([, owner]) => !eliminated.has(owner))),
    }),
    [ground, tunnels, opened, eliminated],
  );
  /** A quién le toca, y si ya invocó en este turno. */
  const [turn, setTurn] = useState(0);
  const [summonedThisTurn, setSummonedThisTurn] = useState(false);
  const active = players[turn]!;
  /** Reparto inicial y, con lo que queda en los mazos, la tirada de aparición en cada portal. */
  const [dealt] = useState(() => {
    const { decks, hands } = deal(players);
    const spawned = spawn(map.portals, decks);
    // Los eventos se mezclan después: el reparto y la aparición no los disparan.
    return { hands, ...spawned, decks: addEvents(spawned.decks) };
  });
  const [hands, setHands] = useState(dealt.hands);
  /** Portal cuya tirada se está mostrando antes del primer turno, y si ya se ve su resultado. */
  const [spawning, setSpawning] = useState<{ index: number; landed: boolean } | null>(
    opening && dealt.rolls.length > 0 ? { index: 0, landed: false } : null,
  );
  /** Lo que todavía no salió en las tiradas no se ve en el mapa. */
  const unrolled = new Set(spawning ? dealt.rolls.slice(spawning.index + (spawning.landed ? 1 : 0)).map((roll) => roll.spot) : []);
  const rolled = <T,>(things: ReadonlyMap<string, T>) =>
    unrolled.size ? new Map([...things].filter(([spot]) => !unrolled.has(spot))) : things;
  const spawnRoll = spawning ? dealt.rolls[spawning.index]! : undefined;
  /** Lo que sigue en el suelo. */
  const [loot, setLoot] = useState(() => {
    if (!free) return dealt.loot;
    // Sin restricciones hay además un botín de muestra junto al primer jugador: MTs y bayas aún no existen.
    const [q, r] = [...ground.trainers].find(([, seat]) => seat === players[0]!.id)![0].split(',').map(Number) as [number, number];
    const near = neighbors({ q, r }).map(key).find((id) => ground.tunnels.has(id) && !ground.camps.has(id) && !ground.portals.has(id) && !dealt.neutrals.has(id));
    const cards = [{ kind: 'baya' as const, name: 'Baya de prueba' }, { kind: 'mt' as const, name: 'MT de prueba' }];
    return near ? drop(dealt.loot, near, { pokeball: 3 }, cards) : dealt.loot;
  });
  /** Montones que un escuadrón puede saquear, de a uno: el escuadrón está en `squad`. */
  const [looting, setLooting] = useState<{ squad: string; spots: readonly string[] } | null>(null);
  /** El montón que se está examinando. */
  const [examining, setExamining] = useState<string | null>(null);
  const hand = hands[active.id];
  const setHand = (change: (cards: readonly PokemonCard[]) => readonly PokemonCard[]) =>
    setHands((current) => ({ ...current, [active.id]: change(current[active.id]) }));
  const [decks, setDecks] = useState(dealt.decks);
  const [discards, setDiscards] = useState<Record<Deck, readonly PokemonCard[]>>(() =>
    perDeck((deck) => [SAMPLE_DISCARDS[deck]]),
  );
  /** Experiencia de cada jugador: se gana venciendo combates. */
  const [xp, setXp] = useState(
    () => Object.fromEntries(players.map((other) => [other.id, 0])) as Record<PlayerId, number>,
  );
  /** Jugadores que ya gastaron su habilidad de una vez por partida. */
  const [spent, setSpent] = useState<ReadonlySet<PlayerId>>(new Set<PlayerId>());
  const spend = (id: PlayerId) => !free && setSpent((current) => new Set(current).add(id));
  /** Carta que se está arrastrando sobre los mazos. */
  const [offered, setOffered] = useState<TradeOffer | null>(null);

  /** Paso de la línea de tiempo: avanza con cada invocación. */
  const [time, setTime] = useState(1);
  /** Escuadrones en el mapa, por hexágono; incluye el E de cada jugador y los neutrales. */
  const [summoned, setPlaced] = useState<ReadonlyMap<string, PlacedSquad>>(
    () =>
      new Map([
        ...[...initialSquads(players, map)].map(([spot, placed]): [string, PlacedSquad] => [
          spot,
          { ...placed, balls: free || placed.owner === players[0]!.id ? P1_COUNTS : SAMPLE_COUNTS },
        ]),
        ...dealt.neutrals,
        ...(free ? SAMPLE_RIVALS : []).map(({ squad, dq, dr, card }): [string, PlacedSquad] => {
          const [q, r] = trainerSpot(players[0]!.id, initialSquads(players, map)).split(',').map(Number) as [number, number];
          const balls = { pokeball: 2, superball: 0, ultraball: 0 };
          return [key({ q: q + dq, r: r + dr }), { owner: players[1]!.id, squad, members: [card], trainers: [], balls }];
        }),
      ]),
  );
  /** Sin restricciones nada queda gastado: cada cambio devuelve movimientos y acciones. */
  const setSummoned = (
    change: ReadonlyMap<string, PlacedSquad> | ((current: ReadonlyMap<string, PlacedSquad>) => ReadonlyMap<string, PlacedSquad>),
  ) =>
    setPlaced((current) => {
      const next = typeof change === 'function' ? change(current) : change;
      return free ? newTurn(next) : next;
    });
  /** Lo que se mira para decidir qué se puede hacer. */
  const rules = free ? unrestricted(summoned) : summoned;
  /** Representantes elegidos: propios de la sesión, fuera del estado de la partida. */
  const [faces, setFaces] = useState<Faces>({});
  /** Carta que se está arrastrando sobre el mapa. */
  /** Se está eligiendo de dónde robar: la carta obligatoria del turno, o la de «Entrenar». */
  const [drawing, setDrawing] = useState<'turno' | 'entrenar' | null>(free ? null : 'turno');
  /** Carta recién robada al empezar el turno, a la espera de quedársela o descartarla. */
  const [drawn, setDrawn] = useState<PokemonCard | null>(null);
  /** El popup de robo está oculto para mirar la partida; lo pendiente sigue pendiente. */
  const [peek, setPeek] = useState(false);
  /** Eventos que esperan el final del turno. */
  const [events, setEvents] = useState<readonly EventCard[]>([]);
  /**
   * Eventos recién salidos, que se muestran de a uno antes de encolarse, y la carta que salió después, que se
   * entrega al terminar.
   */
  const [revealing, setRevealing] = useState<{
    events: readonly EventCard[];
    card?: PokemonCard;
    turnDraw: boolean;
  } | null>(null);
  /** El turno se está cerrando: posición en la cola del evento que se resuelve, o `null`. */
  const [solving, setSolving] = useState<number | null>(null);
  const resolving = solving !== null;
  /** Último evento que ya hizo el giro al salir, para no repetirlo al volver de «Ver partida». */
  const [turned, setTurned] = useState<string | null>(null);
  useEffect(() => {
    if (!drawing && !revealing && !resolving) setPeek(false);
  }, [drawing, revealing, resolving]);
  /** Trabajo recién completado: la forma que salió espera que se la coloque. */
  const [placing, setPlacing] = useState<{
    spot: string;
    task: Task;
    shape: Shape;
    card?: TileCard;
    /** Colocación de un evento: dónde puede ir, qué decir y las losetas que faltan. */
    at?: readonly string[];
    title?: string;
    then?: readonly Shape[];
  } | null>(null);
  /** Tiradas de aparición por mostrar, de a una. */
  const [rolls, setRolls] = useState<readonly { id: number; place: string; outcome: TileSpawn; apply: () => void }[]>([]);
  const rollId = useRef(0);
  /** Portales abiertos por una Sala del trono. */
  const [thrones, setThrones] = useState<ReadonlySet<string>>(new Set());
  /** Un evento de excavación se está aplicando: al terminar se pasa al siguiente. */
  const [acting, setActing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  /** Lo que queda del mazo de excavación y cuántos eventos salieron de él. */
  const [excavation, setExcavation] = useState<readonly ExcavationCard[]>(() => shuffle(EXCAVATION_CARDS));
  const [unowns, setUnowns] = useState(0);
  /** Los Guardianes que todavía no salieron. */
  const [guardians, setGuardians] = useState(() => shuffle(GUARDIANS));
  /** El d4 de la loseta recién colocada, y lo que entrega al caer. */
  const [reward, setReward] = useState<{ value: number; deck?: boolean; result: string; apply: () => void } | null>(null);
  /** Hexágono de apoyo señalado y cuántas veces se giró. */
  const [aim, setAim] = useState<{ anchor?: string; turns: number }>({ turns: 0 });
  /** La forma que salió no entraba en ningún lado. */
  const [noRoom, setNoRoom] = useState<{ task: Task; name: string } | null>(null);
  /** Loseta recién colocada: levanta polvo y sacude la pantalla. */
  const [dust, setDust] = useState<{ cells: readonly string[]; before: ReadonlySet<string> } | null>(null);
  useEffect(() => {
    if (!dust) return;
    const timer = window.setTimeout(() => setDust(null), DUST_MS);
    return () => window.clearTimeout(timer);
  }, [dust]);
  const rotate = () => setAim((current) => ({ ...current, turns: current.turns + 1 }));
  /** El combate en pantalla, entre el escuadrón que ataca y el elegido como objetivo. */
  const [fight, setFight] = useState<{ attack: string; defense: string; forced: boolean } | null>(null);
  /** Se está eligiendo contra quién combate el escuadrón de `targeting`. */
  const [targeting, setTargeting] = useState<string | null>(null);
  /** Escuadrones del jugador en turno que lo empezaron junto a un enemigo y todavía no combatieron. */
  const [due, setDue] = useState<ReadonlySet<string>>(new Set<string>());
  const obligations = forcedCombats(active.id, summoned).filter(({ spot }) => due.has(spot));
  /** Aviso de lo que dejó el último combate. */
  const [fallen, setFallen] = useState<string | null>(null);
  /** Hasta resolver los combates obligatorios, la carta del turno, los eventos y la forma pendiente no se hace otra cosa. */
  const owesDraw =
    drawing === 'turno' || drawn !== null || revealing !== null || resolving || placing !== null || rolls.length > 0 || reward !== null || fight !== null || looting !== null || obligations.length > 0;
  const [aimed, setAimed] = useState<PokemonCard | null>(null);
  /** Carta soltada en el mapa, a la espera de que se elija el hexágono. */
  const [summoning, setSummoning] = useState<PokemonCard | null>(null);

  /** Escuadrones en juego de cada jugador (además del E). */
  const [squads, setSquads] = useState(
    () =>
      Object.fromEntries(
        players.map((other, i) => [other.id, free && i === 1 ? SAMPLE_RIVALS.map(({ squad }) => squad) : other.squads]),
      ) as Record<PlayerId, readonly Squad[]>,
  );

  const members: Partial<Record<PlayerId, SquadMembers>> = {};
  /** Qué le queda por hacer a cada escuadrón del jugador en turno. */
  const status: SquadStatuses = {};
  const balls: Partial<Record<PlayerId, SquadBalls>> = {};
  for (const [spot, placed] of rules) {
    if (placed.owner === 'neutral') continue;
    (members[placed.owner] ??= {})[placed.squad] = unitsOf(placed);
    (balls[placed.owner] ??= {})[placed.squad] = placed.balls;
    if (placed.owner !== active.id) continue;
    status[placed.squad] = { moved: !!placed.task || !!placed.moved || !!placed.held || remainingMovement(placed) === 0, acted: !!placed.acted, blocked: isBlocked(spot, rules) };
  }
  const { id: player, extraSquad = false } = active;
  /** «Chismes y Trastos» activado: la próxima invocación del turno sale un recurso más barata. */
  const [discount, setDiscount] = useState(false);
  /** Destino elegido, a la espera de que se diga qué recurso descontar. */
  const [paying, setPaying] = useState<string | null>(null);
  const squad = nextSquad(squads[player], extraSquad);
  const card = summoning ?? aimed;
  const targets = card && summonTargets(card, player, summoned, squad, map);
  /**
   * Invocar es la acción principal del E, y en una sola se pueden invocar varios: queda abierta hasta que se
   * termina, se hace otra cosa o pasa el turno.
   */
  const [invoking, setInvoking] = useState(false);
  const summoner = () => rules.get(trainerSpot(player, rules))!;
  const summonerBusy = () => !!summoner().task || (!invoking && !!summoner().acted);
  /** Lo que se puede pagar por la carta, con o sin descuento. */
  const payable = (chosen: PokemonCard) =>
    [chosen.cost, ...(discount ? discounts(chosen.cost).map((option) => option.cost) : [])].filter((cost) =>
      canAfford(cost, addBalls(summoner().balls, undefined)),
    );
  const whyNot = (chosen: PokemonCard, options: Targets) =>
    owesDraw
      ? fight || obligations.length > 0 ? 'Primero resolvé el combate' : looting ? 'Primero decidí qué saquear' : placing ? 'Primero colocá la forma' : resolving ? 'Primero resolvé los eventos' : 'Primero robá tu carta del turno'
      : summoner().task
      ? `El escuadrón E está ${summoner().task === 'excavar' ? 'excavando' : 'derrumbando'}`
      : summonerBusy()
        ? 'El escuadrón E ya usó su acción principal'
        : summonProblem({ ...chosen, cost: payable(chosen)[0] ?? chosen.cost }, addBalls(summoner().balls, undefined), options, squad);
  const problem = card && whyNot(card, targets!);

  /** Invocaciones en viaje hacia la pestaña de su escuadrón. */
  const [flights, setFlights] = useState<readonly FlightPath[]>([]);

  /** Se mide antes de actualizar: el hexágono destino deja de estar resaltado al invocar. */
  const fly = (dex: number, spot: string, toSquad: Squad) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const hex = document.querySelector(`[data-spot="${spot}"]`)?.getBoundingClientRect();
    const tab = document.querySelector(`[data-squad="${player}-${toSquad}"]`)?.getBoundingClientRect();
    if (!hex || !tab) return;
    const path = {
      id: performance.now(),
      dex,
      color: active.color,
      from: { x: hex.x + hex.width / 2, y: hex.y + hex.height / 2 },
      // Debajo del número de la pestaña, donde aparece el icono.
      to: { x: tab.x + tab.width / 2, y: tab.y + tab.width + 8 },
    };
    setFlights((current) => [...current, path]);
  };

  /** Lleva la ball ganada desde el centro de los mazos hasta el escuadrón E, que late al recibirla. */
  const earn = (ball: keyof Balls) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const decks = document.querySelector('.decks')?.getBoundingClientRect();
    // Va al E; si todavía no tenía de ese tipo, a su viñeta.
    const home = `[data-squad="${player}-E"]`;
    const slot = (document.querySelector(`${home} [data-ball="${ball}"]`) ?? document.querySelector(home))?.getBoundingClientRect();
    if (!decks || !slot) return;
    const path = {
      id: performance.now(),
      ball,
      color: '#fff',
      from: { x: decks.x + decks.width / 2, y: decks.y + decks.height / 2 },
      to: { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2 },
    };
    setFlights((current) => [...current, path]);
  };

  /** Lo recogido al pasar viaja del mapa a los recursos del escuadrón, una ball detrás de otra. */
  const collect = (path: readonly string[], squad: Squad) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tab = `[data-squad="${player}-${squad}"]`;
    let sent = 0;
    const picked = path.flatMap((id) => {
      const found = loot.get(id);
      // Los montones con cartas no se recogen solos.
      const pile = found && !found.cards.length && document.querySelector(`[data-loot="${id}"]`)?.getBoundingClientRect();
      if (!found || !pile) return [];
      return COST_BALLS.flatMap((ball) => {
        const slot = (document.querySelector(`${tab} [data-ball="${ball}"]`) ?? document.querySelector(tab))?.getBoundingClientRect();
        if (!slot) return [];
        return Array.from({ length: found.balls[ball] }, () => ({
          id: performance.now() + sent,
          ball,
          squad,
          delay: 110 * sent++,
          color: '#fff',
          from: { x: pile.x + pile.width / 2, y: pile.y + pile.height / 2 },
          to: { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2 },
        }));
      });
    });
    if (picked.length) setFlights((current) => [...current, ...picked]);
  };

  /** Al llegar, el recurso que recibió la ball da un latido. */
  const land = (path: FlightPath) => {
    setFlights((current) => current.filter((other) => other !== path));
    if (path.ball) {
      document
        .querySelector(`[data-squad="${player}-${path.squad ?? 'E'}"] [data-ball="${path.ball}"]`)
        ?.animate([{ scale: 1 }, { scale: 1.8 }, { scale: 1 }], { duration: 450, easing: 'ease-out' });
    }
  };

  /** Hexágono cuyo detalle se está viendo. */
  const [inspected, setInspected] = useState<PlacedSquad | null>(null);
  const closeDetail = useCallback(() => setInspected(null), []);

  const spotOf = ({ owner, squad: wanted }: SquadRef) =>
    [...summoned].find(([, placed]) => placed.owner === owner && placed.squad === wanted)?.[0];

  /** Menú contextual abierto, movimiento en curso y fusión a la espera de confirmación. */
  const [menu, setMenu] = useState<{ spot: string; x: number; y: number } | null>(null);
  const [move, setMove] = useState<{ from: string; path: readonly string[] } | null>(null);
  const [merge, setMerge] = useState<{ from: string; to: string } | null>(null);
  /** Ruta confirmada que el escuadrón está recorriendo. */
  const [walk, setWalk] = useState<readonly string[] | null>(null);
  /** Separación en curso: primero se elige el Pokémon (`index`) y después a dónde va. */
  const [split, setSplit] = useState<{ from: string; index?: number } | null>(null);
  const splitting = split?.index === undefined ? null : splitTargets(split.from, split.index, summoned, map);
  /** Teletransporte en curso: se está eligiendo a dónde va el escuadrón de `teleport`. */
  const [teleport, setTeleport] = useState<string | null>(null);
  /** El salto ya elegido, mientras se ve el efecto: primero se desvanece en `from` y después aparece en `to`. */
  const [warp, setWarp] = useState<{ from: string; to: string; arrived: boolean } | null>(null);
  const teleporting = teleport ? teleportTargets(teleport, summoned, map) : null;
  const closeMenu = useCallback(() => setMenu(null), []);
  /** Efecto de la última habilidad usada. */
  const [fx, setFx] = useState<{ id: number; kind: FxKind; at: string; via?: string; to?: string } | null>(null);
  const play = (kind: FxKind, at: string, via?: string, to?: string) => setFx({ id: performance.now(), kind, at, via, to });
  useEffect(() => {
    if (!fx) return;
    const timer = window.setTimeout(() => setFx(null), FX_MS);
    return () => window.clearTimeout(timer);
  }, [fx]);
  /** Lo que sacó Psyduck en el 1d4 antes de moverse. */
  const [roll, setRoll] = useState<number | null>(null);
  /** «Atraer» en curso: primero el escuadrón, después la figura (si hay varias) y por último dónde cae. */
  const [pulling, setPulling] = useState<{ onix: string; from?: string; index?: number } | null>(null);
  const freeSquad = (owner: PlayerId) => nextSquad(squads[owner], players.find((other) => other.id === owner)!.extraSquad ?? false) !== undefined;
  const pullable = pulling ? pullTargets(pulling.onix, summoned, map, freeSquad) : [];
  const pullingTo =
    pulling?.from && pulling.index !== undefined
      ? { create: pullSpots(pulling.onix, pulling.from, pulling.index, summoned, map), join: [] }
      : pulling
        ? { create: [], join: pulling.from ? [] : pullable.map((target) => target.spot) }
        : null;
  useEffect(() => {
    if (!pulling) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setPulling(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [pulling]);

  /** Antes de mover a Psyduck se tira 1d4, una vez por turno: con un 4 no se mueve. */
  const confused = (spot: string) => {
    const mover = summoned.get(spot)!;
    if (!has(mover, isPsyduck) || mover.rolled) return false;
    const value = Math.floor(Math.random() * 4) + 1;
    setSummoned((current) => new Map(current).set(spot, { ...current.get(spot)!, rolled: true, ...(value === 4 && { confused: true }) }));
    setRoll(value);
    if (value === 4) play('confusion', spot);
    return value === 4;
  };

  const activate = (spot: string, id: AbilityId) => {
    setMenu(null);
    setInspected(null);
    setHovered(null);
    if (id === 'onix') {
      setInvoking(false);
      return setPulling({ onix: spot });
    }
    const home = summoned.get(spot)!.squad === 'E';
    setSummoned(useAbility(spot, id, summoned));
    play(id, spot);
    if (id !== 'mrmime') return setInvoking(false);
    setDiscount(true);
    // Usada desde el E, su acción queda como la de invocar.
    if (home) setInvoking(true);
  };

  const pickPull = (id: string) => {
    if (!pulling) return;
    if (!pulling.from) {
      const { members: found } = pullable.find((target) => target.spot === id)!;
      return setPulling({ ...pulling, from: id, index: found.length === 1 ? found[0] : undefined });
    }
    const source = summoned.get(pulling.from)!;
    const alone = unitsOf(source).length === 1;
    const number =
      alone || source.owner === 'neutral'
        ? source.squad
        : nextSquad(squads[source.owner], players.find((other) => other.id === source.owner)!.extraSquad ?? false)!;
    setSummoned(pull(pulling.onix, pulling.from, pulling.index!, id, number, summoned));
    const { owner } = source;
    if (!alone && owner !== 'neutral') setSquads((current) => ({ ...current, [owner]: [...current[owner], number] }));
    play('onix', pulling.onix, pulling.from, id);
    setPulling(null);
  };

  /** Se está eligiendo a quién soltar. */
  const [releasing, setReleasing] = useState(false);
  const cancelMove = () => {
    setMove(null);
    setMerge(null);
    setTeleport(null);
  };
  const reach = move && reachable(move.from, rules, map);
  /** Escuadrón bajo el puntero, y si se lo señaló desde el panel o desde el mapa. */
  const [hovered, setHovered] = useState<(SquadRef & { from: 'panel' | 'map' }) | null>(null);
  const spotlight = hovered ? spotOf(hovered) : undefined;

  /** Durante una invocación los clics son para elegir destino, no para ver detalles. */
  const inspect = (spot: string) => {
    if (summoning || move || walk || warp || split || teleport || placing || pulling || targeting) return;
    setInspected(summoned.get(spot) ?? null);
  };
  const hoverSpot = (spot: string | null) => {
    const placed = spot ? summoned.get(spot) : undefined;
    setHovered(placed && placed.owner !== 'neutral' ? { owner: placed.owner, squad: placed.squad, from: 'map' } : null);
  };

  useEffect(() => {
    if (!summoning) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setSummoning(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [summoning]);

  useEffect(() => {
    if (!move) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && cancelMove();
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [move]);

  /** Solo se manda sobre los escuadrones propios. */
  const openMenu = (spot: string, x: number, y: number) => {
    if (owesDraw || drawing || summoning || move || walk || warp || split || teleport || releasing || pulling || targeting || summoned.get(spot)?.owner !== player) return;
    setMenu({ spot, x, y });
  };

  /** Empezar o continuar una excavación o un derrumbe gasta la acción principal; al completarse sale una forma. */
  const setTask = (spot: string, task: Task) => {
    const result = work(summoned.get(spot)!, task);
    setSummoned((current) => new Map(current).set(spot, result.squad));
    if (!result.done) return;
    // La carta dice la forma, también al derrumbar; derrumbando se ignora el resto, salvo los eventos.
    const drawn = drawTile(excavation);
    setExcavation(drawn.rest);
    if (drawn.events.length > 0) {
      setUnowns(unowns + drawn.events.length);
      const { owner, squad: own } = result.squad;
      const origin = { owner: owner as PlayerId, squad: own, spot };
      const queued = drawn.events.map((event, i) => ({ ...queuedEvent(event, unowns + i + 1), origin }));
      setRevealing({ events: queued, card: undefined, turnDraw: false });
    }
    const shape = shapeOf(drawn.card);
    const card = task === 'excavar' ? drawn.card : undefined;
    if (placements(shape, spot, task, map, summoned).length === 0) return setNoRoom({ task, name: shape.name });
    setInspected(null);
    setHovered(null);
    setAim({ turns: 0 });
    setPlacing({ spot, task, shape, card });
  };

  const hexGap = (a: string, b: string) => distance(hexOf(a), hexOf(b));
  const options = useMemo(
    () => {
      if (!placing) return [];
      const all = placements(placing.shape, placing.spot, placing.task, map, summoned, placing.at);
      if (placing.card?.reward.kind !== 'guardian') return all;
      // El portal del Guardián va lo más lejos posible de los excavadores.
      const away = (option: (typeof all)[number]) => (option.portal ? hexGap(option.portal, placing.spot) : 0);
      const most = Math.max(0, ...all.map(away));
      return all.filter((option) => away(option) === most);
    },
    [placing, map, summoned],
  );
  /** De las formas de apoyarse en `anchor`, la que toca según los giros. */
  const optionAt = (anchor: string) => {
    const here = options.filter((option) => option.anchor === anchor);
    return here[aim.turns % here.length];
  };

  const place = (anchor: string) => {
    if (!placing) return;
    const { cells, portal } = optionAt(anchor)!;
    const next = reshape(tunnels, cells, placing.task);
    setTunnels(next);
    setDust({ cells, before: tunnels });
    // Un trabajo que se quedó sin terreno al lado no se puede continuar: se abandona.
    const after = { ...map, tunnels: next };
    // Sobre un portal que ya estaba no se abre otro.
    if (portal && !map.portals.has(portal)) {
      setOpened(new Set([...opened, portal]));
      after.portals = new Set([...map.portals, portal]);
    }
    setSummoned((current) => {
      const result = new Map(current);
      for (const [spot, squad] of current) {
        if (!squad.task || availableTasks(spot, current, after).includes(squad.task)) continue;
        const { task: _, work: __, ...idle } = squad;
        result.set(spot, idle);
      }
      return result;
    });
    if (portal && placing.shape.name === 'Sala del trono') setThrones((now) => new Set(now).add(portal));
    setPlacing(null);
    // Los eventos que salieron con esta loseta la recuerdan.
    const remember = (queued: EventCard) => (queued.origin && !queued.tile ? { ...queued, tile: cells } : queued);
    if (!placing.at) {
      setEvents((now) => now.map(remember));
      setRevealing((now) => now && { ...now, events: now.events.map(remember) });
    }
    if (placing.then?.length) {
      const [shape, ...then] = placing.then;
      setPlacing({ ...placing, shape: shape!, at: anywhere({ ...after, tunnels: next }), then });
    }
    if (placing.card) grant(placing.card, placing.spot, cells, portal);
  };

  /** Muestra las tiradas una tras otra; cada una aplica su resultado al caer. */
  const spawnMany = (targets: readonly { place: string; apply: (outcome: TileSpawn) => void }[]) => {
    let left = decks;
    const queued = targets.map(({ place, apply }) => {
      const outcome = tileSpawn(left);
      left = outcome.decks;
      return { id: rollId.current++, place, outcome, apply: () => apply(outcome) };
    });
    setDecks(left);
    setRolls((now) => [...now, ...queued]);
  };

  /** La carta aparecida queda de neutral en `at` o, si no puede, cerca; el mapa va hasta ahí. */
  const appear = (found: PokemonCard, at: string, near: readonly string[] = []) =>
    setSummoned((current) => {
      const { placed, spot } = addNeutral(current, found, at, map, near);
      if (spot) setFollow({ spot });
      return placed;
    });

  const giveBalls = (spot: string, balls: Balls) =>
    setSummoned((current) => {
      const squad = current.get(spot);
      return squad ? new Map(current).set(spot, { ...squad, balls: addBalls(squad.balls, balls) }) : current;
    });

  /** En un portal, las balls quedan en el suelo y la carta aparece encima. */
  const atPortal = (portal: string, outcome: TileSpawn) => {
    if (outcome.balls) setLoot((floor) => drop(floor, portal, outcome.balls));
    if (outcome.card) appear(outcome.card, portal);
    setFollow({ spot: portal });
  };

  /** Lo que trae la carta de excavación una vez colocada su loseta. */
  const grant = (card: TileCard, spot: string, cells: readonly string[], portal?: string) => {
    // El mapa ya con la loseta, y sus hexágonos de más lejos a más cerca de los excavadores.
    const far = [...cells].sort((a, b) => hexGap(b, spot) - hexGap(a, spot)).filter((id) => id !== portal && !loot.has(id));
    const dug = { ...map, tunnels: new Set([...map.tunnels, ...cells]), portals: portal ? new Set([...map.portals, portal]) : map.portals };
    const put = (found: PokemonCard, at: string) =>
      setSummoned((current) => {
        const { placed, spot: where } = addNeutral(current, found, at, dug, far);
        if (where) setFollow({ spot: where });
        return placed;
      });
    const excavators = (outcome: TileSpawn, cardAt: string | undefined) => {
      if (outcome.balls) giveBalls(spot, outcome.balls);
      if (outcome.card) put(outcome.card, cardAt ?? portal ?? spot);
    };
    const target = far.find((id) => !summoned.has(id));
    if (card.reward.kind === 'aparicion') {
      return spawnMany([{ place: 'Excavación', apply: (outcome) => excavators(outcome, target) }]);
    }
    if (card.reward.kind === 'trono') {
      return spawnMany([{ place: 'Sala del trono', apply: (outcome) => excavators(outcome, portal ?? target) }]);
    }
    if (card.reward.kind === 'guardian') {
      const next = guardians[guardians.length - 1];
      if (next && portal && !summoned.has(portal)) {
        setGuardians(guardians.slice(0, -1));
        setSummoned((current) => new Map(current).set(portal, { owner: 'neutral', squad: '1', members: [next], trainers: [] }));
        setFollow({ spot: portal });
      }
      const home = portal ?? target;
      if (!home) return;
      // Las cartas arman escuadra con el Guardián si entran; si no, quedan al lado. Los recursos, en el portal.
      return spawnMany(
        Array.from({ length: card.reward.rolls }, (_, i) => ({
          place: `${card.shape} ${i + 1}`,
          apply: (outcome: TileSpawn) => {
            if (outcome.balls) setLoot((floor) => drop(floor, home, outcome.balls));
            if (!outcome.card) return;
            const beside = neighbors(hexOf(home)).map(key).filter((id) => cells.includes(id));
            setSummoned((current) => addNeutral(current, outcome.card!, home, dug, beside).placed);
          },
        })),
      );
    }
    const value = rollDie(4);
    if (card.reward.kind === 'balls') {
      const { ball } = card.reward;
      return setReward({
        value,
        result: `Recibe ${value} ${ball[0]!.toUpperCase()}${ball.slice(1)}`,
        apply: () =>
          setSummoned((current) => {
            const squad = current.get(spot)!;
            return new Map(current).set(spot, { ...squad, balls: addBalls(squad.balls, { pokeball: 0, superball: 0, ultraball: 0, [ball]: value }) });
          }),
      });
    }
    if (card.reward.kind !== 'carta') return;
    const deck = SPAWN_DECKS[value - 1]!;
    const drawnReward = drawReward(decks, deck);
    const where = farthest(cells, spot, (id) => summoned.has(id) || loot.has(id) || id === portal);
    const found = where ? drawnReward.card : undefined;
    if (found) setFollow({ spot: where! });
    setReward({
      value,
      deck: true,
      result: found ? `Aparece ${found.name}` : 'No aparece nada',
      apply: () => {
        if (!found) return;
        setDecks(drawnReward.decks);
        setSummoned((current) => new Map(current).set(where!, { owner: 'neutral', squad: '1', members: [found], trainers: [] }));
      },
    });
  };

  useEffect(() => {
    if (!placing) return;
    const onKey = (e: KeyboardEvent) => e.key.toLowerCase() === 'r' && rotate();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [placing]);

  const run = (spot: string, next: Action) => {
    if (next === 'mover') return startMove(spot);
    if (next === 'separar') {
      setHovered(null);
      setInspected(null);
      return setSplit({ from: spot });
    }
    if (next === 'teletransportar') {
      if (confused(spot)) return;
      setHovered(null);
      setInspected(null);
      return setTeleport(spot);
    }
    setInvoking(false);
    setTask(spot, next);
  };

  const finishSplit = (to: string) => {
    if (!split || split.index === undefined) return;
    const fresh = !summoned.has(to);
    setSummoned(splitSquad(split.from, split.index, to, squad!, summoned));
    if (fresh) setSquads((current) => ({ ...current, [player]: [...current[player], squad!] }));
    setSplit(null);
    setInvoking(false);
  };

  useEffect(() => {
    if (!split) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setSplit(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [split]);

  /** Elegida una acción del menú. */
  const choose = (spot: string, next: Action) => {
    setMenu(null);
    run(spot, next);
  };

  /** Al descarte de su mazo, ya sin la marca de entrenada. */
  const discard = ({ noTrade: _, ...card }: PokemonCard) => {
    const deck = card.deck!;
    setDiscards((current) => ({ ...current, [deck]: [...current[deck], card] }));
  };

  /** La carta va al descarte de su mazo y el E cobra su coste. */
  const finishRelease = (spot: string, index: number, card: PokemonCard) => {
    const result = release(trainerSpot(player, summoned), spot, index, summoned);
    setSummoned(result.placed);
    discard(card);
    if (result.freed) {
      setSquads((current) => ({ ...current, [player]: current[player].filter((other) => other !== result.freed) }));
    }
    setReleasing(false);
  };

  useEffect(() => {
    if (!releasing) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setReleasing(false);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [releasing]);

  const startMove = (from: string) => {
    if (confused(from)) return;
    setHovered(null);
    setInspected(null);
    setMove({ from, path: [from] });
  };

  /** Confirmado el movimiento, el escuadrón recorre la ruta. */
  const startWalk = (path: readonly string[]) => {
    cancelMove();
    setInvoking(false);
    setWalk(path);
  };

  /** El escuadrón pasa de `from` a `to`; si había uno propio, se juntan y libera un número. */
  const relocate = (from: string, to: string, move = moveSquad) => {
    const result = move(from, to, summoned);
    // Sobre lo último: mientras camina se pudo cambiar una carta por una ball.
    setSummoned((current) => move(from, to, current).placed);
    if (result.freed) {
      setSquads((current) => ({ ...current, [player]: current[player].filter((other) => other !== result.freed) }));
    }
  };

  /** Recién al llegar cambia de hexágono. */
  const finishMove = () => {
    const path = walk!;
    // Antes de mover: después las balls ya no están en el mapa para medirlas.
    const to = path[path.length - 1]!;
    collect(path, walkSquad(path[0]!, to, path.length - 1, summoned, map).placed.get(to)!.squad);
    relocate(path[0]!, path[path.length - 1]!, (from, to, placed) => {
      const result = walkSquad(from, to, path.length - 1, placed, map);
      return { ...result, placed: pickUp(path, to, result.placed, loot).placed };
    });
    const { left, found } = pickUp(path, path[0]!, summoned, loot);
    setLoot(left);
    if (found.length) setLooting({ squad: to, spots: found });
    setWalk(null);
  };

  /** Elegido el destino, el escuadrón se desmaterializa; recién entonces cambia de lugar. */
  const finishTeleport = (from: string, to: string) => {
    cancelMove();
    setInvoking(false);
    setWarp({ from, to, arrived: false });
  };

  useEffect(() => {
    if (!warp) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(
      () => {
        if (warp.arrived) return setWarp(null);
        relocate(warp.from, warp.to);
        spend(player);
        if (loot.get(warp.to)?.cards.length) setLooting({ squad: warp.to, spots: [warp.to] });
        setWarp({ ...warp, arrived: true });
      },
      still ? 0 : WARP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [warp]);

  const pickTeleport = (to: string) => {
    if (!teleport || merge) return;
    if (summoned.has(to)) setMerge({ from: teleport, to });
    else finishTeleport(teleport, to);
  };

  useEffect(() => {
    if (!teleport) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && cancelMove();
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [teleport]);

  /** Clic en un destino: si hay un escuadrón propio, antes se confirma la fusión. */
  const pickDestination = (to: string) => {
    if (!move || merge || to === move.from || !canStop(to, map)) return;
    const path = extendPath(move.path, to, move.from, rules, map);
    if (summoned.has(to)) {
      setMove({ ...move, path });
      setMerge({ from: move.from, to });
    } else startWalk(path);
  };

  const startSummon = (chosen: PokemonCard) => {
    if (walk || warp) return;
    setSplit(null);
    setTeleport(null);
    setMerge(null);
    setReleasing(false);
    setPulling(null);
    setPaying(null);
    const options = summonTargets(chosen, player, summoned, squad, map);
    if (!whyNot(chosen, options)) setSummoning(chosen);
  };

  /** Paga el coste y pone a la criatura en un escuadrón nuevo o en uno propio; la carta sale de la mano. */
  const summon = (spot: string, cost?: PokemonCard['cost']) => {
    if (!summoning || problem) return;
    // Con descuento, antes se elige qué recurso se ahorra.
    if (!cost && discount && discounts(summoning.cost).length > 0) return setPaying(spot);
    const joined = targets!.join.includes(spot);
    if (!joined && !squad) return;
    const next = summonInto(summoning, spot, player, squad, summoned, cost);
    if (cost && cost !== summoning.cost) setDiscount(false);
    setPaying(null);
    const placed = next.get(spot)!;
    fly(summoning.dex, spot, placed.squad);
    if (timeAdvance === 'invocacion' || !summonedThisTurn) setTime((step) => advance(step, players.length));
    setSummonedThisTurn(true);
    setSummoned(next);
    setInvoking(true);
    if (!joined) setSquads((current) => ({ ...current, [player]: [...current[player], squad!] }));
    setHand((cards) => cards.filter((other) => other !== summoning));
    setSummoning(null);
  };

  /** La carta va al descarte de su mazo y el jugador en turno suma una ball. */
  const trade = ({ card, ball }: TradeOffer) => {
    const { deck } = card;
    if (!deck || owesDraw) return;
    setSummoning(null);
    earn(ball);
    setHand((cards) => cards.filter((other) => other !== card));
    setDiscards((current) => ({ ...current, [deck]: [...current[deck], card] }));
    setSummoned((current) => giveBall(player, ball, current));
  };

  /** A dónde tiene que ir el mapa: el escuadrón E de quien empieza su turno; al arrancar, el del primero. */
  const [follow, setFollow] = useState<{ spot: string } | null>(() => ({ spot: trainerSpot(players[0]!.id, summoned) }));

  /** Con un combate obligatorio, el mapa va a ese encuentro; resuelto, al siguiente. */
  const nextFight = obligations[0]?.spot;
  useEffect(() => {
    if (nextFight) setFollow({ spot: nextFight });
  }, [nextFight, turn]);

  const spawnSpot = spawnRoll?.spot;
  useEffect(() => {
    if (spawnSpot) setFollow({ spot: spawnSpot });
  }, [spawnSpot]);

  /** Lo que estaba a medio elegir se descarta. */
  const clearChoices = () => {
    setSummoning(null);
    setAimed(null);
    setOffered(null);
    setMenu(null);
    cancelMove();
    setSplit(null);
    setInspected(null);
    setHovered(null);
    setSummonedThisTurn(false);
    setInvoking(false);
    setReleasing(false);
    setDrawing(null);
    setPulling(null);
    setPaying(null);
    setRoll(null);
    setTargeting(null);
  };

  const passTurn = (placed = summoned, out = eliminated) => {
    clearChoices();
    setDiscount(false);
    let next = (turn + 1) % players.length;
    while (out.has(players[next]!.id) && next !== turn) next = (next + 1) % players.length;
    const id = players[next]!.id;
    setSummoned((current) => endAbilities(newTurn(current), id));
    setTurn(next);
    setDrawing(free ? null : 'turno');
    setDue(new Set(forcedCombats(id, placed).map(({ spot }) => spot)));
    setFollow({ spot: trainerSpot(id, placed) });
  };

  useEffect(() => {
    if (!targeting) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setTargeting(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [targeting]);

  const startFight = (attack: string, defense: string, forced: boolean) => {
    setTargeting(null);
    setMenu(null);
    setInspected(null);
    setHovered(null);
    setInvoking(false);
    setFallen(null);
    setFight({ attack, defense, forced });
  };

  const colorOf = (id: PlayerId) => players.find((other) => other.id === id)!.colorId;
  const ownerName = (owner: PlacedSquad['owner']) => (owner === 'neutral' ? 'Neutral' : players.find((other) => other.id === owner)!.name);
  const squadName = (placed: PlacedSquad) =>
    placed.egg ? `el huevo de ${ownerName(placed.owner)}` : placed.owner === 'neutral' ? `${placed.members[0]!.name} (neutral)` : `el ${placed.squad} de ${ownerName(placed.owner)}`;

  /** El tablero para pelear, con los huevos solos como objetivos. */
  const field = withEggs(summoned, players.map((other) => other.id).filter((id) => !eliminated.has(id)), map);
  const combatSides = fight && fighters(fight.attack, fight.defense, field);
  const fighter = (spots: readonly string[]): Fighter => {
    const lead = field.get(spots[0]!)!;
    const { owner } = lead;
    return {
      name: ownerName(owner),
      color:
        players.find((other) => other.id === owner)?.color ?? (lead.members.some((member) => member.guardian) ? GUARDIAN_COLOR : NEUTRAL_COLOR),
      neutral: owner === 'neutral',
      // El representante de la regla general, sin contar el que se haya elegido en la sesión.
      squads: spots.map((spot) => {
        const placed = field.get(spot)!;
        if (placed.egg) return { name: 'Huevo', art: eggCard(colorOf(placed.owner as PlayerId)).art! };
        const figure = owner === 'neutral' ? undefined : figureOf(trainersOf(placed));
        if (figure) return { name: figure === 'team-rocket' ? 'Equipo Rocket' : trainerUnit(figure).name, art: `trainers/${figure}.png` };
        const { name, dex, art } = largest(placed.members);
        return { name, art: art ?? `sprites/cartas/${String(dex).padStart(4, '0')}.png` };
      }),
      units: sideUnits(spots, field, colorOf, map),
    };
  };

  const consequences = (won: Side) => {
    const result = resolveCombat(combatSides!, won, field, map);
    const lines = [`Salen de la partida: ${result.removed.map(squadName).join(', ')}.`];
    if (result.winner !== 'neutral') {
      lines.push(`${ownerName(result.winner)} gana ${result.xp.toLocaleString('es-AR')} EXP y ${result.bonus} Superball.`);
    }
    if (result.taken > 0) lines.push(`Recibe ${result.taken} ball${result.taken === 1 ? '' : 's'} del derrotado.`);
    const balls = result.drops.reduce((total, pile) => total + ballCount(pile.balls), 0);
    const cards = result.drops.reduce((total, pile) => total + pile.cards.length, 0);
    if (balls + cards > 0) {
      lines.push(`Cae al suelo: ${[balls && `${balls} ball${balls === 1 ? '' : 's'}`, cards && `${cards} carta${cards === 1 ? '' : 's'}`].filter(Boolean).join(' y ')}.`);
    }
    if (result.eliminated) lines.push(`${ownerName(result.eliminated)} queda eliminado.`);
    return lines;
  };

  const finishFight = (won: Side) => {
    const { attack, forced } = fight!;
    const result = resolveCombat(combatSides!, won, field, map);
    const placed = result.placed;
    setLoot((current) => result.drops.reduce((floor, pile) => drop(floor, pile.spot, pile.balls, pile.cards), current));
    // El vencedor puede saquear en el acto; lo que deje queda en el suelo.
    if (result.winner !== 'neutral' && placed.has(result.receiver) && result.drops.length) {
      setLooting({ squad: result.receiver, spots: result.drops.map((pile) => pile.spot) });
    }
    // El ataque voluntario es la acción principal; el obligatorio no gasta nada.
    const attacker = placed.get(attack);
    if (!forced && attacker) placed.set(attack, { ...attacker, acted: true });
    setFight(null);
    setSummoned(placed);
    // Quien ya peleó, aunque sea de refuerzo, cumplió con su combate.
    setDue((current) => new Set([...current].filter((spot) => !combatSides!.ataque.includes(spot))));
    const { winner, eliminated: loser } = result;
    if (winner !== 'neutral') setXp((current) => ({ ...current, [winner]: current[winner] + result.xp }));
    setSquads((current) => {
      const next = { ...current };
      for (const { owner, squad: gone } of result.removed) {
        if (owner !== 'neutral') next[owner] = next[owner].filter((other) => other !== gone);
      }
      return next;
    });
    if (!loser) return;
    const out = new Set([...eliminated, loser]);
    setEliminated(out);
    const alive = players.filter((other) => !out.has(other.id));
    setFallen(`${ownerName(loser)} quedó eliminado.${alive.length === 1 ? ` Solo queda ${alive[0]!.name} en la partida.` : ''}`);
    if (loser === player) passTurn(placed, out);
  };

  /** Quien está parado sobre el montón examinado, si es del jugador en turno, puede saquearlo. */
  const standing = examining !== null && summoned.get(examining)?.owner === player ? examining : null;
  const lootSpot = looting ? looting.spots[0]! : examining;
  const lootSquad = looting?.squad ?? standing;
  const nextPile = () => {
    setExamining(null);
    setLooting((current) => (current && current.spots.length > 1 ? { ...current, spots: current.spots.slice(1) } : null));
  };
  const takeLoot = (choice: Choice) => {
    const result = take(loot, lootSpot!, choice);
    setLoot(result.floor);
    setSummoned((current) => {
      const squad = current.get(lootSquad!)!;
      // Un neutral no junta nada.
      if (squad.owner === 'neutral') return current;
      return new Map(current).set(lootSquad!, {
        ...squad,
        balls: addBalls(squad.balls, result.balls),
        ...(result.cards.length > 0 && { items: [...(squad.items ?? []), ...result.cards] }),
      });
    });
    nextPile();
  };

  /** Lo que quedaba sin usar al pedir finalizar el turno, a la espera de confirmación. */
  const [unused, setUnused] = useState<readonly Pending[] | null>(null);
  useEffect(() => {
    if (!unused) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setUnused(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [unused]);

  /** Sin restricciones nada se gasta, así que no hay de qué avisar. */
  const askEndTurn = () => {
    const canInvoke = hand.some(
      (card) => !summonProblem({ ...card, cost: payable(card)[0] ?? card.cost }, addBalls(summoner().balls, undefined), summonTargets(card, player, summoned, squad, map), squad),
    );
    const canUseAbility = (spot: string) =>
      foesOf(spot, field).length > 0 || abilitiesOf(spot, summoned, map, freeSquad).some((entry) => entry.id);
    const pending = free ? [] : pendingSquads(player, summoned, map, canInvoke, canUseAbility);
    if (pending.length === 0) return endTurn();
    setMenu(null);
    setInspected(null);
    setUnused(pending);
  };

  /** Con eventos encolados, antes de pasar el turno se resuelven. */
  const endTurn = () => {
    setUnused(null);
    if (events.length === 0) return passTurn();
    clearChoices();
    setSolving(0);
  };

  /** Se pasa al siguiente y, resuelto el último, se vacía la cola. */
  const nextEvent = () => {
    if (solving! + 1 < events.length) return setSolving(solving! + 1);
    setEvents([]);
    setSolving(null);
    passTurn();
  };

  /** Los eventos de excavación hacen lo suyo; los de los mazos todavía no tienen efecto. */
  const resolveEvent = () => {
    const event = events[solving!]!;
    if (!event.effect) return nextEvent();
    setActing(true);
    run_(event);
  };

  const run_ = (event: EventCard) => {
    const origin = event.origin!;
    const here = spotOf(origin) ?? origin.spot;
    /** Roba losetas, salteando los eventos. */
    const tiles = (count: number) => {
      let left = excavation;
      const shapes = Array.from({ length: count }, () => {
        const next = drawTile(left);
        left = next.rest;
        return shapeOf(next.card);
      });
      setExcavation(left);
      return shapes;
    };
    const place_ = (shape: Shape, at: readonly string[], title: string, then: readonly Shape[] = []) => {
      setAim({ turns: 0 });
      if (placements(shape, here, 'excavar', map, summoned, at).length === 0) return setNoRoom({ task: 'excavar', name: shape.name });
      setPlacing({ spot: here, task: 'excavar', shape, at, title, then });
    };
    const portalName = (portal: string) => {
      const number = portalNumbers(map).get(portal);
      return number ? `Portal ${number}` : map.opened?.has(portal) ? 'Portal nuevo' : 'Foso central';
    };
    switch (event.effect!) {
      case 'dos-losetas': {
        const [first, second] = tiles(2);
        return place_(first!, anywhere(map), 'Evento: colocá las losetas', [second!]);
      }
      case 'descartes':
        return setChoosing(true);
      case 'marcha': {
        const goal = [...portalNumbers(map)].find(([, number]) => number === 1)?.[0];
        if (!goal) return;
        setFollow({ spot: goal });
        setSummoned((current) => march(current, goal, map));
        return;
      }
      case 'pokemon': {
        const { card: found, rest } = drawCard(decks.pokeball);
        const at = twoAway(here, summoned, map, event.tile);
        if (!found || !at) return;
        setDecks({ ...decks, pokeball: rest });
        setFollow({ spot: at });
        return setSummoned((current) => {
          const { placed } = addNeutral(current, found, at, map);
          return placed.has(here) && placed.get(here)!.owner === origin.owner ? retreat(here, at, placed, map).placed : placed;
        });
      }
      case 'portales':
        return spawnMany([...map.portals].map((portal) => ({ place: portalName(portal), apply: (outcome) => atPortal(portal, outcome) })));
      case 'portal-cercano': {
        const portal = nearestPortal(here, map);
        if (portal) spawnMany([{ place: portalName(portal), apply: (outcome) => atPortal(portal, outcome) }]);
        return;
      }
      case 'loseta-portal': {
        const [shape] = tiles(1);
        const value = rollDie(4);
        const from = [...new Set([...portalNumbers(map).keys(), ...thrones])];
        return setReward({
          value,
          result: `A ${value} de un portal`,
          apply: () => place_(shape!, awayFrom(from, value, map), `Evento: colocá a ${value} de un portal numerado o de Sala del trono`),
        });
      }
    }
  };

  // Terminado el efecto (sin nada más por elegir ni mostrar), sigue la cola.
  useEffect(() => {
    if (!acting || placing || choosing || reward || rolls.length > 0 || noRoom) return;
    // Un momento para ver lo que pasó en el mapa antes de seguir.
    const timer = window.setTimeout(() => {
      setActing(false);
      nextEvent();
    }, 1800);
    return () => window.clearTimeout(timer);
  });

  useEffect(() => {
    if (!invoking || summoning || menu || move || split || teleport || inspected) return;
    const finish = (e: KeyboardEvent) => e.key === 'Escape' && setInvoking(false);
    window.addEventListener('keydown', finish);
    return () => window.removeEventListener('keydown', finish);
  }, [invoking, summoning, menu, move, split, teleport, inspected]);

  /** La carta robada llega al jugador. */
  const receive = (card: PokemonCard, turnDraw: boolean) => {
    if (free) return setHand((cards) => [...cards, card]);
    // La del mazo en el turno todavía se puede descartar por recursos; las demás van directo a la mano.
    if (turnDraw) return setDrawn(card);
    setHand((cards) => [...cards, { ...card, noTrade: true }]);
  };

  /** Elegida la pila: «Entrenar» gasta al E en el acto. */
  const spendDraw = () => {
    const mode = drawing;
    setDrawing(null);
    if (mode !== 'entrenar') return;
    setSummoned((current) => train(trainerSpot(player, current), current));
    setInvoking(false);
  };

  /** Del mazo, para el turno o para «Entrenar»: los eventos que salgan se muestran antes que la carta. */
  const takeFromDeck = (deck: Deck) => {
    if ((!drawing && !free) || revealing || resolving || placing || decks[deck].length === 0) return;
    const { events: found, card, rest } = drawCard(decks[deck]);
    setDecks({ ...decks, [deck]: rest });
    const turnDraw = drawing === 'turno';
    spendDraw();
    if (found.length > 0) return setRevealing({ events: found, card, turnDraw });
    if (card) receive(card, turnDraw);
  };

  const takeFromDiscard = (deck: Deck) => {
    const top = draw(discards[deck]);
    if (!top || !drawing) return;
    setDiscards({ ...discards, [deck]: top.rest });
    spendDraw();
    receive(top.card, false);
  };

  /** El evento a la vista pasa a la cola; visto el último, llega la carta. */
  const enqueue = () => {
    const [first, ...others] = revealing!.events;
    setEvents((current) => [...current, first!]);
    if (others.length > 0) return setRevealing({ ...revealing!, events: others });
    setRevealing(null);
    if (revealing!.card) receive(revealing!.card, revealing!.turnDraw);
  };

  const keepDrawn = () => {
    setHand((cards) => [...cards, drawn!]);
    setDrawn(null);
  };

  const discardDrawn = (ball: keyof Balls, amount: number) => {
    earn(ball);
    discard(drawn!);
    setSummoned((current) => giveBall(player, ball, current, amount));
    setDrawn(null);
  };

  useEffect(() => {
    if (drawing !== 'entrenar') return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setDrawing(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [drawing]);

  /** Evento en pantalla: el que se resuelve o el que acaba de salir. */
  const shown = solving !== null ? events[solving] : revealing?.events[0];

  return (
    <main className={dust ? 'home shake' : 'home'}>
      <h1 className="visually-hidden">Poke Evil</h1>
      {free && (
        <>
          <button
            type="button"
            className="gear browse"
            aria-label="Explorador de mazos"
            title="Explorador de mazos"
            onClick={() => setBrowsing(true)}
          >
            ▦
          </button>
          {browsing && <DeckBrowser onClose={closeBrowser} />}
          <button
            type="button"
            className="gear dice"
            aria-label="Lanzar un d12"
            title="Lanzar un d12"
            onClick={() => setDicing(true)}
          >
            d12
          </button>
          {dicing && <DiceRoller color={active.color} onClose={closeDice} />}
        </>
      )}
      <Decks
        decks={decks}
        discards={discards}
        offered={offered}
        onDraw={free ? takeFromDeck : undefined}
      />
      <PlayersPanel
        balls={balls}
        squads={squads}
        members={members}
        status={status}
        hands={hands}
        turn={player}
        xp={xp}
        spent={spent}
        highlighted={hovered}
        onFocusTrainer={(id) => !eliminated.has(id) && setFollow({ spot: trainerSpot(id, summoned) })}
        onHover={(ref) => setHovered(ref && { ...ref, from: 'panel' })}
        eliminated={eliminated}
        onOpen={(ref) => {
          const spot = spotOf(ref);
          if (spot) inspect(spot);
        }}
      />
      <Timeline steps={timelineSteps(players.length)} current={time} />
      <EventQueue events={events} solving={peek ? null : solving} />
      <BoardViewport
        follow={follow}
        focus={summoning !== null || splitting !== null || teleport !== null || pulling !== null || targeting !== null}
        reveal={hovered?.from === 'panel' ? spotlight : undefined}
        notice={
          fallen ? (
            <div className="confirm" role="alertdialog" aria-label="Jugador eliminado">
              <p>{fallen}</p>
              <button type="button" onClick={() => setFallen(null)} autoFocus>
                Entendido
              </button>
            </div>
          ) : obligations.length > 0 && !fight ? (
            <div className="confirm aside" role="alertdialog" aria-label="Combate obligatorio">
              <p>Combate obligatorio: elegí por dónde empezar.</p>
              {obligations.flatMap(({ spot, squad: own }) =>
                foesOf(spot, summoned).map((foe) => (
                  <button key={`${spot}-${foe}`} type="button" onClick={() => startFight(spot, foe, true)}>
                    Escuadrón {own.squad} contra {squadName(summoned.get(foe)!)}
                  </button>
                )),
              )}
            </div>
          ) : targeting ? (
            <div className="board-notice" role="status">
              Elegí contra quién combate el escuadrón {summoned.get(targeting)!.squad}
              <button type="button" onClick={() => setTargeting(null)}>
                Cancelar
              </button>
            </div>
          ) : paying && summoning ? (
            <div className="confirm" role="alertdialog" aria-label="Descuento de Mr. Mime">
              <p>Chismes y Trastos: ¿qué recurso descontás al invocar a {summoning.name}?</p>
              {discounts(summoning.cost)
                .filter((option) => canAfford(option.cost, addBalls(summoner().balls, undefined)))
                .map((option) => (
                  <button key={option.ball} type="button" onClick={() => summon(paying, option.cost)}>
                    1 <BallIcon id={option.ball} />
                  </button>
                ))}
              {canAfford(summoning.cost, addBalls(summoner().balls, undefined)) && (
                <button type="button" onClick={() => summon(paying, summoning.cost)}>
                  Sin descuento
                </button>
              )}
              <button type="button" onClick={() => setPaying(null)}>
                Cancelar
              </button>
            </div>
          ) : pulling ? (
            <div className={pulling.from && pulling.index === undefined ? 'confirm' : 'board-notice'} role="status">
              {!pulling.from ? 'Tail Whip: elegí a qué escuadrón atraer' : pulling.index === undefined ? 'Tail Whip: ¿a quién atraés?' : 'Tail Whip: elegí dónde cae'}
              {pulling.from &&
                pulling.index === undefined &&
                pullable
                  .find((target) => target.spot === pulling.from)
                  ?.members.map((index) => (
                    <button key={index} type="button" onClick={() => setPulling({ ...pulling, index })}>
                      {unitsOf(summoned.get(pulling.from!)!)[index]!.name}
                    </button>
                  ))}
              <button type="button" onClick={() => setPulling(null)}>
                Cancelar
              </button>
            </div>
          ) : roll === 4 ? (
            <div className="confirm" role="alertdialog" aria-label="Psyduck confundido">
              <p>Psyduck sacó un 4: está demasiado confundido y su escuadrón no se mueve este turno.</p>
              <button type="button" onClick={() => setRoll(null)} autoFocus>
                Entendido
              </button>
            </div>
          ) : noRoom ? (
            <div className="confirm" role="alertdialog" aria-label="Sin lugar">
              <p>
                Salió «{noRoom.name}» y no entra junto al escuadrón: {noRoom.task === 'excavar' ? 'la excavación' : 'el derrumbe'} no
                cambió el terreno.
              </p>
              <button type="button" onClick={() => setNoRoom(null)} autoFocus>
                Entendido
              </button>
            </div>
          ) : placing ? (
            <div className={placing.card ? 'board-notice wraps low' : 'board-notice wraps'} role="status">
              {placing.title ?? `${placing.task === 'excavar' ? 'Excavación completa' : 'Derrumbe completo'}: colocá`} «{placing.shape.name}»
              {placing.card && <small>{placing.card.text}</small>}
              <button type="button" onClick={rotate}>
                Girar (R o clic derecho)
              </button>
            </div>
          ) : releasing ? (
            <div className="confirm" role="dialog" aria-label="Soltar">
              <p>¿A quién soltar? Su carta va al descarte y el escuadrón E recibe su coste.</p>
              {releasable(trainerSpot(player, summoned), rules).map(({ spot, index, card, squad: from }) => (
                <button key={`${spot}-${index}`} type="button" onClick={() => finishRelease(spot, index, card)}>
                  {card.name} ({from}) +
                  {COST_BALLS.filter((ball) => card.cost[ball]).map((ball) => (
                    <span key={ball}>
                      {' '}
                      {card.cost[ball]}
                      <BallIcon id={ball} />
                    </span>
                  ))}
                </button>
              ))}
              <button type="button" onClick={() => setReleasing(false)} autoFocus>
                Cancelar
              </button>
            </div>
          ) : split ? (
            <div className="board-notice" role="status">
              {split.index === undefined
                ? `Elegí a quién separar del escuadrón ${summoned.get(split.from)!.squad}`
                : `Elegí a dónde va ${unitsOf(summoned.get(split.from)!)[split.index]!.name}${splitting!.join.length ? ' (amarillo: sumar a un escuadrón)' : ''}`}
              <button type="button" onClick={() => setSplit(null)}>
                Cancelar
              </button>
            </div>
          ) : merge ? (
            <div className="confirm" role="alertdialog" aria-label="Juntar escuadrones">
              <p>
                ¿Juntar el escuadrón {summoned.get(merge.from)!.squad} con el {summoned.get(merge.to)!.squad}?
              </p>
              <button
                type="button"
                onClick={() => (teleport ? finishTeleport(merge.from, merge.to) : startWalk(move!.path))}
                autoFocus
              >
                Juntar
              </button>
              <button type="button" onClick={cancelMove}>
                Cancelar {teleport ? 'teletransporte' : 'movimiento'}
              </button>
            </div>
          ) : teleport ? (
            <div className="board-notice" role="status">
              Elegí dónde se materializa el escuadrón {summoned.get(teleport)!.squad}
              {teleporting!.join.length > 0 && ' (amarillo: sumar a un escuadrón)'}
              <button type="button" onClick={cancelMove}>
                Cancelar
              </button>
            </div>
          ) : move ? (
            <div className="board-notice" role="status">
              {roll !== null && has(summoned.get(move.from)!, isPsyduck) && `Psyduck sacó ${roll}. `}
              Elegí a dónde mover el escuadrón {summoned.get(move.from)!.squad}
              <button type="button" onClick={cancelMove}>
                Cancelar
              </button>
            </div>
          ) : inspected && !card ? (
            <SquadDetail
              inspected={inspected}
              egg={(() => {
                const spot = inspected.owner === 'neutral' ? undefined : spotOf({ owner: inspected.owner, squad: inspected.squad });
                return spot && onOwnEgg(spot, inspected.owner, map) ? players.find((other) => other.id === inspected.owner)!.colorId : undefined;
              })()}
              onClose={closeDetail}
            />
          ) : card ? (
            <div className={problem ? 'board-notice forbidden' : 'board-notice'} role="status">
              {problem ??
                (summoning
                  ? `Elegí dónde invocar a ${card.name}${targets!.join.length ? ' (amarillo: sumar a un escuadrón)' : ''}`
                  : `Soltá para invocar a ${card.name}`)}
              {summoning && (
                <button type="button" onClick={() => setSummoning(null)}>
                  Cancelar
                </button>
              )}
            </div>
          ) : invoking && (
            <div className="board-notice" role="status">
              Invocando: arrastrá al mapa las cartas que quieras
              <button type="button" onClick={() => setInvoking(false)}>
                Terminar invocación
              </button>
            </div>
          )
        }
      >
        <HomeBoard
          map={map}
          loot={rolled(loot)}
          onExamine={(spot) => !looting && !fight && setExamining(spot)}
          summoned={rolled(summoned)}
          turn={player}
          targets={(targeting ? { create: [], join: foesOf(targeting, field) } : null) ?? pullingTo ?? splitting ?? teleporting ?? (targets && !problem ? targets : { create: [], join: [] })}
          targetLabel={targeting ? 'Combatir contra' : pulling ? (pulling.from ? 'Traer a' : 'Atraer desde') : undefined}
          onPick={targeting ? (spot) => startFight(targeting, spot, false) : pulling ? pickPull : splitting ? finishSplit : teleporting ? pickTeleport : summoning ? (spot) => summon(spot) : undefined}
          fx={fx ?? undefined}
          picking={split && split.index === undefined ? split.from : undefined}
          onPickMember={(index) => setSplit({ ...split!, index })}
          faces={faces}
          dust={dust ?? undefined}
          placement={
            placing
              ? {
                  task: placing.task,
                  anchors: new Set(options.map((option) => option.anchor)),
                  cells: (aim.anchor && optionAt(aim.anchor)?.cells) || [],
                  starts: (aim.anchor && optionAt(aim.anchor)?.starts) || [],
                  portal: aim.anchor ? optionAt(aim.anchor)?.portal : undefined,
                  onHover: (anchor) => setAim((current) => (current.anchor === anchor ? current : { anchor, turns: 0 })),
                  onPick: place,
                  onRotate: rotate,
                }
              : undefined
          }
          onPickFace={(spot, name) => setFaces((current) => ({ ...current, [faceKey(summoned.get(spot)!)]: name }))}
          onInspect={inspect}
          spotlight={spotlight}
          beacon={hovered?.from === 'panel'}
          onHover={hoverSpot}
          onMenu={openMenu}
          walk={walk ?? undefined}
          warp={warp ? { at: warp.arrived ? warp.to : warp.from, phase: warp.arrived ? 'in' : 'out' } : undefined}
          onArrive={finishMove}
          move={
            move
              ? {
                  reachable: new Set(reach!.keys()),
                  path: move.path,
                  onHover: (to) => {
                    if (!merge) setMove({ ...move, path: extendPath(move.path, to, move.from, rules, map) });
                  },
                  onPick: pickDestination,
                }
              : undefined
          }
        />
      </BoardViewport>
      <Hand player={active} cards={hand} onOffer={setOffered} onTrade={trade} onAim={setAimed} onSummon={startSummon} onGrab={() => {
        setDrawing((current) => (current === 'entrenar' ? null : current));
        setSummoning(null);
        cancelMove();
        setSplit(null);
        setPulling(null);
      }} />
      {menu && (
        <SquadMenu
          title={`Escuadrón ${summoned.get(menu.spot)!.squad}`}
          x={menu.x}
          y={menu.y}
          invoke={summoned.get(menu.spot)!.squad === 'E' ? !summonerBusy() : undefined}
          onInvoke={() => {
            setInvoking(true);
            setInspected(null);
            setMenu(null);
          }}
          release={
            summoned.get(menu.spot)!.squad === 'E' ? releasable(menu.spot, rules).length > 0 : undefined
          }
          train={summoned.get(menu.spot)!.squad === 'E' ? canTrain(menu.spot, rules) : undefined}
          onTrain={() => {
            setDrawing('entrenar');
            setInspected(null);
            setHovered(null);
            setMenu(null);
          }}
          onRelease={() => {
            setReleasing(true);
            setInspected(null);
            setHovered(null);
            setMenu(null);
          }}
          combat={foesOf(menu.spot, field).length > 0 ? !rules.get(menu.spot)!.acted && !rules.get(menu.spot)!.task : undefined}
          onCombat={() => {
            const foes = foesOf(menu.spot, field);
            if (foes.length === 1) return startFight(menu.spot, foes[0]!, false);
            setMenu(null);
            setInspected(null);
            setHovered(null);
            setTargeting(menu.spot);
          }}
          canMove={[...reachable(menu.spot, rules, map).keys()].some((id) => id !== menu.spot && canStop(id, map))}
          moveNote={
            rules.get(menu.spot)!.task
              ? rules.get(menu.spot)!.task === 'excavar' ? 'excavando' : 'derrumbando'
              : isBlocked(menu.spot, rules)
              ? 'bloqueado'
              : isConfused(rules.get(menu.spot)!)
              ? 'Psyduck confundido'
              : summoned.get(menu.spot)!.held
                ? 'un recién invocado ya se movió'
                : summoned.get(menu.spot)!.moved
                  ? 'ya se movió'
                  : undefined
          }
          usedNote={summoned.get(menu.spot)!.acted ? 'acción usada' : undefined}
          onMove={() => choose(menu.spot, 'mover')}
          // Con un trabajo en curso, lo único que se le puede pedir es continuarlo.
          tasks={availableTasks(menu.spot, rules, map).filter(
            (task) => !rules.get(menu.spot)!.task || rules.get(menu.spot)!.task === task,
          )}
          task={summoned.get(menu.spot)!.task}
          onTask={(task) => choose(menu.spot, task)}
          split={squad && unitsOf(summoned.get(menu.spot)!).length > 1 ? canSplit(menu.spot, rules, map) : undefined}
          onSplit={() => choose(menu.spot, 'separar')}
          // Como pide la carta, hace falta además un escuadrón libre.
          rocket={
            trainersOf(summoned.get(menu.spot)!).includes('giovanni')
              ? !rules.get(menu.spot)!.task && squad !== undefined && canDivide(menu.spot, summoned)
              : undefined
          }
          onRocket={() => {
            setSummoned(divide(menu.spot, summoned));
            spend(player);
            setInvoking(false);
            setMenu(null);
          }}
          teleport={
            canTeleport(summoned.get(menu.spot)!)
              ? !rules.get(menu.spot)!.task && !spent.has(player) && Object.values(teleportTargets(menu.spot, summoned, map)).some((ids) => ids.length > 0)
              : undefined
          }
          onTeleport={() => choose(menu.spot, 'teletransportar')}
          abilitySpent={spent.has(player)}
          abilities={abilitiesOf(menu.spot, rules, map, freeSquad)}
          onAbility={(id) => activate(menu.spot, id)}
          onClose={closeMenu}
        />
      )}
      <button type="button" className="end-turn" style={{ borderColor: active.color }} disabled={walk !== null || warp !== null || owesDraw} onClick={askEndTurn}>
        Finalizar turno
      </button>
      {fight && combatSides && (
        <CombatView
          key={`${fight.attack}-${fight.defense}`}
          sides={{ ataque: fighter(combatSides.ataque), defensa: fighter(combatSides.defensa) }}
          chooser={firstChooser(fighter(combatSides.ataque).units, fighter(combatSides.defensa).units)}
          consequences={consequences}
          onCancel={fight.forced ? undefined : () => setFight(null)}
          onDone={finishFight}
        />
      )}
      {!fight && lootSpot !== null && loot.has(lootSpot) && (
        <LootDialog
          key={lootSpot}
          pile={loot.get(lootSpot)!}
          taker={
            lootSquad !== null && summoned.has(lootSquad) ? squadName(summoned.get(lootSquad)!) : undefined
          }
          onTake={takeLoot}
          onClose={nextPile}
        />
      )}
      {unused && (
        <div className="drawn" role="alertdialog" aria-label="Quedan acciones sin usar">
          <h2>Todavía te queda por hacer</h2>
          <ul className="unused">
            {unused.map(({ squad: own, move: canMove, action }) => (
              <li key={own}>
                Escuadrón {own}: {[canMove && 'movimiento', action && 'acción principal'].filter(Boolean).join(' y ')}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setUnused(null)} autoFocus>
            Seguir jugando
          </button>
          <button type="button" onClick={endTurn}>
            Finalizar igual
          </button>
        </div>
      )}
      {choosing && (
        <DiscardPicker
          discards={discards}
          onTake={(picked) => {
            const owner = events[solving!]!.origin!.owner;
            const taken = picked.map(({ deck, index }) => ({ ...discards[deck][index]!, noTrade: true }));
            setDiscards(perDeck((deck) => discards[deck].filter((_, i) => !picked.some((p) => p.deck === deck && p.index === i))));
            setHands((current) => ({ ...current, [owner]: [...current[owner], ...taken] }));
            setChoosing(false);
          }}
        />
      )}
      {rolls[0] && !reward && (
        <div className="opening">
          <SpawnRoll
            key={rolls[0].id}
            roll={{ spot: '', ...rolls[0].outcome.roll }}
            place={rolls[0].place}
            card={rolls[0].outcome.card?.name}
            color={active.color}
            onLand={rolls[0].apply}
            onNext={() => setRolls((now) => now.slice(1))}
          />
        </div>
      )}
      {reward && (
        <div className="opening">
          <RewardRoll
            value={reward.value}
            deck={reward.deck}
            color={active.color}
            result={reward.result}
            onDone={() => {
              reward.apply();
              setReward(null);
            }}
          />
        </div>
      )}
      {spawnRoll && (
        <div className="opening">
          <SpawnRoll
            key={spawning!.index}
            roll={spawnRoll}
            place={portalNumbers(map).has(spawnRoll.spot) ? `Portal ${portalNumbers(map).get(spawnRoll.spot)}` : 'Foso central'}
            card={dealt.neutrals.get(spawnRoll.spot)?.members[0]!.name}
            onLand={() => setSpawning((now) => now && { ...now, landed: true })}
            onNext={() => {
              const index = spawning!.index + 1;
              if (index < dealt.rolls.length) return setSpawning({ index, landed: false });
              setSpawning(null);
              // Terminadas las tiradas, el mapa vuelve al primer jugador.
              setFollow({ spot: trainerSpot(player, summoned) });
            }}
          />
        </div>
      )}
      {drawing && !spawning && !fight && obligations.length === 0 && !peek && (
        <DeckPicker
          title={drawing === 'turno' ? 'Empieza tu turno: robá una carta' : 'Entrenar: robá una carta'}
          decks={decks}
          discards={discards}
          onDraw={takeFromDeck}
          onRecover={takeFromDiscard}
          onCancel={drawing === 'entrenar' ? () => setDrawing(null) : undefined}
          onPeek={() => setPeek(true)}
        />
      )}
      {(revealing || (resolving && !acting)) && !peek && (
        <div className="drawn" role="dialog" aria-label={resolving ? 'Resolver evento' : 'Evento robado'}>
          <h2>{solving !== null ? `Resolviendo evento ${solving + 1} de ${events.length}` : 'Salió un evento'}</h2>
          <div className="drawn-card">
            <EventCardView
              key={shown!.name}
              card={shown!}
              entering={!resolving && turned !== shown!.name}
              onEntered={() => setTurned(shown!.name)}
            />
          </div>
          <button type="button" onClick={resolving ? resolveEvent : enqueue} autoFocus>
            {resolving ? 'Resolver' : 'Encolar y robar otra'}
          </button>
          <button type="button" onClick={() => setPeek(true)}>
            Ver partida
          </button>
        </div>
      )}
      {peek && (drawing || drawn || revealing || resolving) && (
        <button type="button" className="peek-back" onClick={() => setPeek(false)} autoFocus>
          {drawn ? 'Volver a la carta robada' : revealing || resolving ? 'Volver al evento' : 'Volver a robar'}
        </button>
      )}
      {drawn && !peek && (
        <div className="drawn" role="dialog" aria-label="Carta robada">
          <div className="drawn-card">
            <Card card={drawn} />
          </div>
          <button type="button" onClick={keepDrawn} autoFocus>
            Quedármela
          </button>
          {drawOptions(drawn).map(({ ball, amount }) => (
            <button key={ball} type="button" onClick={() => discardDrawn(ball, amount)}>
              Descartar por {amount} <BallIcon id={ball} />
            </button>
          ))}
          <button type="button" onClick={() => setPeek(true)}>
            Ver partida
          </button>
        </div>
      )}
      {flights.map((path) => (
        <Flight
          key={path.id}
          {...path}
          onDone={() => land(path)} />
      ))}
    </main>
  );
}
