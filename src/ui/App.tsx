import { useCallback, useEffect, useState } from 'react';
import { SAMPLE_DISCARDS, perDeck, type Deck, type PokemonCard } from '../domain/cards';
import type { PlayerId } from '../domain/players';
import { deal } from '../domain/deal';
import type { TimeAdvance } from '../domain/match';
import { draw } from '../domain/piles';
import { nextSquad, type Squad, type SquadRef } from '../domain/squads';
import { availableTasks, canSplit, extendPath, moveSquad, reachable, splitSquad, splitTargets, canDivide, divide, canTeleport, teleportTargets } from '../domain/move';
import { mapFor } from '../domain/board';
import { initialSquads, trainerSpot, pay, summonProblem, summonTargets, unitsOf, trainersOf, type PlacedSquad, type Task } from '../domain/summon';
import type { TradeOffer } from '../domain/trade';
import { HomeBoard } from '../art/HomeBoard';
import { BoardViewport } from './BoardViewport';
import { Decks } from './Decks';
import { Flight, type FlightPath } from './Flight';
import { Hand } from './Hand';
import { PlayersPanel } from './PlayersPanel';
import type { ResourceCounts } from './Resources';
import { SquadDetail } from './SquadDetail';
import { usePlayers } from './players';
import { advance, timelineSteps } from '../domain/timeline';
import { Timeline } from './Timeline';
import { SquadMenu, TASK_NAME } from './SquadMenu';
import type { SquadMembers } from './Squads';

/** Valores de muestra hasta que existan las reglas de recursos. */
const SAMPLE_COUNTS: ResourceCounts = { pokeball: 1, superball: 2, ultraball: 1 };

/** Lo que se le puede pedir a un escuadrón desde su menú. */
type Action = 'mover' | 'separar' | 'teletransportar' | Task;

const ACTION_NAME: Record<Action, string> = {
  mover: 'Mover',
  separar: 'Separar',
  teletransportar: 'Teletransportarse',
  ...TASK_NAME,
};

/** El jugador 1 arranca con de sobra para probar invocaciones. */
const P1_COUNTS: ResourceCounts = { pokeball: 50, superball: 50, ultraball: 50 };

export function App({ timeAdvance }: { timeAdvance: TimeAdvance }) {
  const players = usePlayers();
  const map = mapFor(players.length);
  /** A quién le toca, y si ya invocó en este turno. */
  const [turn, setTurn] = useState(0);
  const [summonedThisTurn, setSummonedThisTurn] = useState(false);
  const active = players[turn]!;
  const [dealt] = useState(() => deal(players));
  const [hands, setHands] = useState(dealt.hands);
  const hand = hands[active.id];
  const setHand = (change: (cards: readonly PokemonCard[]) => readonly PokemonCard[]) =>
    setHands((current) => ({ ...current, [active.id]: change(current[active.id]) }));
  const [decks, setDecks] = useState(dealt.decks);
  const [discards, setDiscards] = useState<Record<Deck, readonly PokemonCard[]>>(() =>
    perDeck((deck) => [SAMPLE_DISCARDS[deck]]),
  );
  const [resources, setResources] = useState(
    () => Object.fromEntries(
      players.map((other, i) => [other.id, i === 0 ? P1_COUNTS : SAMPLE_COUNTS]),
    ) as Record<PlayerId, ResourceCounts>,
  );
  /** Experiencia de cada jugador; todavía no hay forma de ganarla. */
  const [xp] = useState(
    () => Object.fromEntries(players.map((other) => [other.id, 0])) as Record<PlayerId, number>,
  );
  /** Jugadores que ya gastaron su habilidad de una vez por partida. */
  const [spent, setSpent] = useState<ReadonlySet<PlayerId>>(new Set<PlayerId>());
  const spend = (id: PlayerId) => setSpent((current) => new Set(current).add(id));
  /** Carta que se está arrastrando sobre los mazos. */
  const [offered, setOffered] = useState<TradeOffer | null>(null);

  /** Paso de la línea de tiempo: avanza con cada invocación. */
  const [time, setTime] = useState(1);
  /** Escuadrones en el mapa, por hexágono; incluye el E de cada jugador. */
  const [summoned, setSummoned] = useState<ReadonlyMap<string, PlacedSquad>>(() => initialSquads(players, map));
  /** Carta que se está arrastrando sobre el mapa. */
  const [aimed, setAimed] = useState<PokemonCard | null>(null);
  /** Carta soltada en el mapa, a la espera de que se elija el hexágono. */
  const [summoning, setSummoning] = useState<PokemonCard | null>(null);

  /** Escuadrones en juego de cada jugador (además del E). */
  const [squads, setSquads] = useState(
    () => Object.fromEntries(players.map((other) => [other.id, other.squads])) as Record<PlayerId, readonly Squad[]>,
  );

  const members: Partial<Record<PlayerId, SquadMembers>> = {};
  for (const placed of summoned.values()) (members[placed.owner] ??= {})[placed.squad] = unitsOf(placed);
  const { id: player, extraSquad = false } = active;
  const squad = nextSquad(squads[player], extraSquad);
  const card = summoning ?? aimed;
  const targets = card && summonTargets(card, player, summoned, squad, map);
  const problem = card && summonProblem(card, resources[player], targets!, squad);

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

  /** Lleva la ball ganada desde el centro de los mazos hasta el recurso del jugador, que late al recibirla. */
  const earn = (ball: keyof ResourceCounts) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const decks = document.querySelector('.decks')?.getBoundingClientRect();
    const slot = document.querySelector(`[data-player="${player}"] [data-ball="${ball}"]`)?.getBoundingClientRect();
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

  /** Al llegar, el recurso que recibió la ball da un latido. */
  const land = (path: FlightPath) => {
    setFlights((current) => current.filter((other) => other !== path));
    if (path.ball) {
      document
        .querySelector(`[data-player="${player}"] [data-ball="${path.ball}"]`)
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
  /** Acción que interrumpiría la excavación o el derrumbe en curso, a la espera de confirmación. */
  const [interrupt, setInterrupt] = useState<{ spot: string; next: Action } | null>(null);
  /** Separación en curso: primero se elige el Pokémon (`index`) y después a dónde va. */
  const [split, setSplit] = useState<{ from: string; index?: number } | null>(null);
  const splitting = split?.index === undefined ? null : splitTargets(split.from, split.index, summoned, map);
  /** Teletransporte en curso: se está eligiendo a dónde va el escuadrón de `teleport`. */
  const [teleport, setTeleport] = useState<string | null>(null);
  const teleporting = teleport ? teleportTargets(teleport, summoned, map) : null;
  const closeMenu = useCallback(() => setMenu(null), []);
  const cancelMove = () => {
    setMove(null);
    setMerge(null);
    setTeleport(null);
  };
  const reach = move && reachable(move.from, summoned, map);
  /** Escuadrón bajo el puntero, y si se lo señaló desde el panel o desde el mapa. */
  const [hovered, setHovered] = useState<(SquadRef & { from: 'panel' | 'map' }) | null>(null);
  const spotlight = hovered ? spotOf(hovered) : undefined;

  /** Durante una invocación los clics son para elegir destino, no para ver detalles. */
  const inspect = (spot: string) => {
    if (summoning || move || walk || split || teleport) return;
    setInspected(summoned.get(spot) ?? null);
  };
  const hoverSpot = (spot: string | null) => {
    const placed = spot ? summoned.get(spot) : undefined;
    setHovered(placed ? { owner: placed.owner, squad: placed.squad, from: 'map' } : null);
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
    if (summoning || move || walk || split || teleport || interrupt || summoned.get(spot)?.owner !== player) return;
    setMenu({ spot, x, y });
  };

  const setTask = (spot: string, task?: Task) =>
    setSummoned((current) => new Map(current).set(spot, { ...current.get(spot)!, task }));

  const run = (spot: string, next: Action) => {
    if (next === 'mover') return startMove(spot);
    if (next === 'separar') {
      setHovered(null);
      setInspected(null);
      return setSplit({ from: spot });
    }
    if (next === 'teletransportar') {
      setHovered(null);
      setInspected(null);
      return setTeleport(spot);
    }
    setTask(spot, next);
  };

  const finishSplit = (to: string) => {
    if (!split || split.index === undefined) return;
    const fresh = !summoned.has(to);
    setSummoned(splitSquad(split.from, split.index, to, squad!, summoned));
    if (fresh) setSquads((current) => ({ ...current, [player]: [...current[player], squad!] }));
    setSplit(null);
  };

  useEffect(() => {
    if (!split) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setSplit(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [split]);

  /** Elegida una acción del menú: si interrumpe otra en curso, primero se avisa. */
  const choose = (spot: string, next: Action) => {
    setMenu(null);
    if (summoned.get(spot)!.task) setInterrupt({ spot, next });
    else run(spot, next);
  };

  /** Confirmado el aviso, lo que estaba haciendo se cancela en el momento. */
  const confirmInterrupt = () => {
    const { spot, next } = interrupt!;
    setInterrupt(null);
    setTask(spot, undefined);
    run(spot, next);
  };

  const startMove = (from: string) => {
    setHovered(null);
    setInspected(null);
    setMove({ from, path: [from] });
  };

  /** Confirmado el movimiento, el escuadrón recorre la ruta. */
  const startWalk = (path: readonly string[]) => {
    cancelMove();
    setWalk(path);
  };

  /** El escuadrón pasa de `from` a `to`; si había uno propio, se juntan y libera un número. */
  const relocate = (from: string, to: string) => {
    const result = moveSquad(from, to, summoned);
    setSummoned(result.placed);
    if (result.freed) {
      setSquads((current) => ({ ...current, [player]: current[player].filter((other) => other !== result.freed) }));
    }
  };

  /** Recién al llegar cambia de hexágono. */
  const finishMove = () => {
    relocate(walk![0]!, walk![walk!.length - 1]!);
    setWalk(null);
  };

  /** Materializa el escuadrón en `to` y gasta la habilidad. */
  const finishTeleport = (from: string, to: string) => {
    cancelMove();
    relocate(from, to);
    spend(player);
  };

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
    if (!move || merge || to === move.from) return;
    const path = extendPath(move.path, to, move.from, summoned, map);
    if (summoned.has(to)) {
      setMove({ ...move, path });
      setMerge({ from: move.from, to });
    } else startWalk(path);
  };

  const startSummon = (chosen: PokemonCard) => {
    if (walk) return;
    setInterrupt(null);
    setSplit(null);
    setTeleport(null);
    setMerge(null);
    const options = summonTargets(chosen, player, summoned, squad, map);
    if (!summonProblem(chosen, resources[player], options, squad)) setSummoning(chosen);
  };

  /** Paga el coste y pone a la criatura en un escuadrón nuevo o en uno propio; la carta sale de la mano. */
  const summon = (spot: string) => {
    if (!summoning || problem) return;
    const { cost } = summoning;
    const joined = targets!.join.includes(spot) ? summoned.get(spot)! : null;
    if (!joined && !squad) return;
    const placed: PlacedSquad = joined
      ? { ...joined, members: [...joined.members, summoning] }
      : { owner: player, squad: squad!, members: [summoning] };
    fly(summoning.dex, spot, placed.squad);
    if (timeAdvance === 'invocacion' || !summonedThisTurn) setTime((step) => advance(step, players.length));
    setSummonedThisTurn(true);
    setSummoned((current) => new Map(current).set(spot, placed));
    if (!joined) setSquads((current) => ({ ...current, [player]: [...current[player], squad!] }));
    setResources((current) => ({ ...current, [player]: pay(cost, current[player]) }));
    setHand((cards) => cards.filter((other) => other !== summoning));
    setSummoning(null);
  };

  /** La carta va al descarte de su mazo y el jugador en turno suma una ball. */
  const trade = ({ card, ball }: TradeOffer) => {
    const { deck } = card;
    if (!deck) return;
    setSummoning(null);
    earn(ball);
    setHand((cards) => cards.filter((other) => other !== card));
    setDiscards((current) => ({ ...current, [deck]: [...current[deck], card] }));
    setResources((current) => ({ ...current, [player]: { ...current[player], [ball]: current[player][ball] + 1 } }));
  };

  /** A dónde tiene que ir el mapa: el escuadrón E de quien empieza su turno. */
  const [follow, setFollow] = useState<{ spot: string } | null>(null);

  /** Pasa el turno: lo que estaba a medio elegir se descarta. */
  const endTurn = () => {
    setSummoning(null);
    setAimed(null);
    setOffered(null);
    setMenu(null);
    cancelMove();
    setSplit(null);
    setInterrupt(null);
    setInspected(null);
    setHovered(null);
    setSummonedThisTurn(false);
    const next = (turn + 1) % players.length;
    setTurn(next);
    setFollow({ spot: trainerSpot(players[next]!.id, summoned) });
  };

  /** La carta de arriba del mazo o del descarte pasa a la mano del jugador en turno. */
  const take = (piles: typeof decks, setPiles: typeof setDecks, deck: Deck) => {
    const top = draw(piles[deck]);
    if (!top) return;
    setPiles({ ...piles, [deck]: top.rest });
    setHand((cards) => [...cards, top.card]);
  };

  return (
    <main className="home">
      <h1 className="visually-hidden">Poke Evil</h1>
      <Decks
        decks={decks}
        discards={discards}
        offered={offered}
        onDraw={(deck) => take(decks, setDecks, deck)}
        onRecover={(deck) => take(discards, setDiscards, deck)}
      />
      <PlayersPanel
        resources={resources}
        squads={squads}
        members={members}
        hands={hands}
        turn={player}
        xp={xp}
        spent={spent}
        highlighted={hovered}
        onHover={(ref) => setHovered(ref && { ...ref, from: 'panel' })}
        onOpen={(ref) => {
          const spot = spotOf(ref);
          if (spot) inspect(spot);
        }}
      />
      <Timeline steps={timelineSteps(players.length)} current={time} />
      <BoardViewport
        follow={follow}
        focus={summoning !== null || splitting !== null || teleport !== null}
        reveal={hovered?.from === 'panel' ? spotlight : undefined}
        notice={
          interrupt ? (
            <div className="confirm" role="alertdialog" aria-label="Interrumpir">
              <p>
                El escuadrón {summoned.get(interrupt.spot)!.squad} está{' '}
                {summoned.get(interrupt.spot)!.task === 'excavar' ? 'excavando' : 'derrumbando'}.{' '}
                {interrupt.next === 'mover'
                  ? 'Si se mueve'
                  : interrupt.next === 'separar'
                    ? 'Si se separa'
                    : interrupt.next === 'teletransportar'
                      ? 'Si se teletransporta'
                    : `Si pasa a ${TASK_NAME[interrupt.next].toLowerCase()}`}, se
                interrumpe y se cancela.
              </p>
              <button type="button" onClick={confirmInterrupt}>
                {ACTION_NAME[interrupt.next]} igual
              </button>
              <button type="button" onClick={() => setInterrupt(null)} autoFocus>
                Seguir como está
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
              Elegí a dónde mover el escuadrón {summoned.get(move.from)!.squad}
              <button type="button" onClick={cancelMove}>
                Cancelar
              </button>
            </div>
          ) : inspected && !card ? (
            <SquadDetail inspected={inspected} onClose={closeDetail} />
          ) : card && (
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
          )
        }
      >
        <HomeBoard
          map={map}
          summoned={summoned}
          targets={splitting ?? teleporting ?? (targets && !problem ? targets : { create: [], join: [] })}
          onPick={splitting ? finishSplit : teleporting ? pickTeleport : summoning ? summon : undefined}
          picking={split && split.index === undefined ? split.from : undefined}
          onPickMember={(index) => setSplit({ ...split!, index })}
          onInspect={inspect}
          spotlight={spotlight}
          beacon={hovered?.from === 'panel'}
          onHover={hoverSpot}
          onMenu={openMenu}
          walk={walk ?? undefined}
          onArrive={finishMove}
          move={
            move
              ? {
                  reachable: new Set(reach!.keys()),
                  path: move.path,
                  onHover: (to) => {
                    if (!merge) setMove({ ...move, path: extendPath(move.path, to, move.from, summoned, map) });
                  },
                  onPick: pickDestination,
                }
              : undefined
          }
        />
      </BoardViewport>
      <Hand player={active} cards={hand} onOffer={setOffered} onTrade={trade} onAim={setAimed} onSummon={startSummon} onGrab={() => {
        setSummoning(null);
        cancelMove();
        setSplit(null);
      }} />
      {menu && (
        <SquadMenu
          title={`Escuadrón ${summoned.get(menu.spot)!.squad}`}
          x={menu.x}
          y={menu.y}
          canMove={reachable(menu.spot, summoned, map).size > 1}
          onMove={() => choose(menu.spot, 'mover')}
          tasks={availableTasks(menu.spot, summoned, map)}
          task={summoned.get(menu.spot)!.task}
          onTask={(task) => choose(menu.spot, task)}
          split={squad && unitsOf(summoned.get(menu.spot)!).length > 1 ? canSplit(menu.spot, summoned, map) : undefined}
          onSplit={() => choose(menu.spot, 'separar')}
          // Como pide la carta, hace falta además un escuadrón libre.
          rocket={
            trainersOf(summoned.get(menu.spot)!).includes('giovanni')
              ? squad !== undefined && canDivide(menu.spot, summoned)
              : undefined
          }
          onRocket={() => {
            setSummoned(divide(menu.spot, summoned));
            spend(player);
            setMenu(null);
          }}
          teleport={
            canTeleport(summoned.get(menu.spot)!)
              ? !spent.has(player) && Object.values(teleportTargets(menu.spot, summoned, map)).some((ids) => ids.length > 0)
              : undefined
          }
          onTeleport={() => choose(menu.spot, 'teletransportar')}
          onClose={closeMenu}
        />
      )}
      <button type="button" className="end-turn" style={{ borderColor: active.color }} disabled={walk !== null} onClick={endTurn}>
        Finalizar turno
      </button>
      {flights.map((path) => (
        <Flight
          key={path.id}
          {...path}
          onDone={() => land(path)} />
      ))}
    </main>
  );
}
