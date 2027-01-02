import { Pickaxe } from './Pickaxe';
import { Rocks } from './Rocks';
import { useEffect, useRef, useState, type Dispatch, useLayoutEffect } from 'react';
import { Dust } from './Dust';
import { Warp } from './Warp';
import { AbilityFx, type FxKind } from './AbilityFx';
import { has, isDarkrai, isRock, isConfused } from '../domain/traits';
import { neighbors } from '../domain/hex';
import { key, portalNumbers, type GameMap } from '../domain/board';
import type { PlayerId } from '../domain/players';
import { canChooseFace, faceOf, trainersOf, unitsOf, type Faces, type PlacedSquad, type Targets } from '../domain/summon';
import { combatPairs, isBlocked, isDone, splitTargets } from '../domain/move';
import { largest } from '../domain/squads';
import { toPixel, type Hex } from '../domain/hex';
import { OutlineFilters } from './Outlines';
import { useOwnerColor, usePlayers } from '../ui/players';
import { Token } from './Token';
import { Combat, CombatFilter } from './Combat';
import { Loot } from './Loot';
import type { Floor } from '../domain/loot';
import { figureOf, Trainer } from './Trainer';

export const SIZE = 20;
/** Cada tile es un cuadrado de 840px cuyo hexágono mide 628px de ancho. */
export const TILE_SIDE = (Math.sqrt(3) * SIZE * 840) / 628;
const TILE_VARIANTS = 10;
/** Píxeles de pantalla por unidad del tablero: fija el tamaño de los hexágonos aunque el tablero crezca. */
export const ZOOM = 1.93;

/** Vértices de un hexágono con la punta hacia arriba. */
export function corners(cx: number, cy: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return `${cx + (SIZE - 0.5) * Math.cos(angle)},${cy + (SIZE - 0.5) * Math.sin(angle)}`;
  }).join(' ');
}

const CAMP_SIDE = 28;

/** Rombo con el número de un portal, en la mitad inferior de su hexágono (proporción de la imagen). */
const NUMBER = { width: 18, height: (18 * 184) / 306, center: 11 };

/** El arte de los huevos es de terceros (`public/eggs/`, fuera de git): solo se pide en desarrollo. */
const LOCAL_EGGS = import.meta.env.DEV;

/** El huevo que protege cada jugador, con las manchas de su color. Sin la imagen, queda la fogata. */
export function Egg({ label, color, x, y, filter }: { label: string; color: string; x: number; y: number; filter: string }) {
  const [missing, setMissing] = useState(false);
  const egg = LOCAL_EGGS && !missing;
  const side = egg ? CAMP_SIDE - 2 : CAMP_SIDE;

  return (
    <image
      className="camp"
      role="img"
      aria-label={label}
      href={`${import.meta.env.BASE_URL}${egg ? `eggs/${color}` : 'overlays/campfire'}.png`}
      onError={() => setMissing(true)}
      x={x - side / 2}
      y={y - side / 2}
      width={side}
      height={side}
      filter={filter}
    />
  );
}

/** Marcador del escuadrón señalado: tamaño (proporción de la imagen) y altura de su punta sobre el centro. */
const PIN = { width: 23.6, height: 34, tip: -13 };

/** Milisegundos de hover para que un escuadrón se despliegue. */
const EXPAND_DELAY = 500;

/** Radio de la ronda en que se reparten los integrantes: crece cuando no entran. */
const ringRadius = (count: number) => Math.max(24, (count * 34) / (2 * Math.PI));

/** Cuántas figuras tiene un escuadrón. */
const sizeOf = (squad?: PlacedSquad) => (squad ? unitsOf(squad).length : 0);

/**
 * Lados que tocan los tiles de camino, en el orden de su nombre de archivo. Vienen dibujados para
 * hexágonos de punta plana: girados 30° sirven para los de punta arriba.
 */
const ROAD_SIDES: readonly Hex[] = [
  { q: 1, r: -1 },
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
];

/** Nombre del tile que une el centro de `id` con sus vecinos en la ruta. */
function roadFile(id: string, linked: readonly (string | undefined)[]): string {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return ROAD_SIDES.map((side) => (linked.includes(key({ q: q + side.q, r: r + side.r })) ? '1' : '0')).join('');
}

/** Movimiento en curso: hasta dónde llega, la ruta dibujada y los avisos del puntero. */
export interface MoveView {
  reachable: ReadonlySet<string>;
  path: readonly string[];
  onHover: Dispatch<string>;
  onPick: Dispatch<string>;
}

const randomVariant = () => Math.floor(Math.random() * TILE_VARIANTS);

/** Colocación de la forma que salió al terminar de excavar o derrumbar. */
export interface PlacementView {
  task: 'excavar' | 'derrumbar';
  /** Hexágonos junto al escuadrón donde se puede apoyar un punto inicial. */
  anchors: ReadonlySet<string>;
  /** La forma tal como quedaría, y sus puntos iniciales. */
  cells: readonly string[];
  starts: readonly string[];
  /** Dónde quedaría el portal nuevo. */
  portal?: string;
  onHover: Dispatch<string>;
  onPick: Dispatch<string>;
  onRotate: () => void;
}

/** Muestra de la portada: montaña (no transitable), pradera, portales de aparición y campamentos. */
export function HomeBoard({
  map,
  loot,
  onExamine,
  summoned,
  turn,
  targets,
  onPick,
  onInspect,
  spotlight,
  beacon = false,
  onHover,
  move,
  onMenu,
  walk,
  onArrive,
  picking,
  onPickMember,
  onPickFace,
  faces,
  placement,
  warp,
  dust,
  fx,
  targetLabel,
}: {
  map: GameMap;
  /** Lo que hay en el suelo, por hexágono. */
  loot: Floor;
  /** Clic en la marca de un montón con cartas. */
  onExamine: Dispatch<string>;
  /** A quién le toca: los escuadrones de los demás se ven en gris. */
  turn: PlayerId;
  /** Escuadrón abierto en círculo para elegir cuál de sus Pokémon se separa. */
  picking?: string;
  onPickMember: Dispatch<number>;
  /** Elegido en el círculo quién representa al escuadrón en el mapa (un nombre que no es de un Pokémon: el personaje). */
  onPickFace: (id: string, name: string) => void;
  /** Los representantes elegidos en esta sesión. */
  faces: Faces;
  placement?: PlacementView;
  /** Teletransporte en curso: de qué hexágono se va (`out`) o en cuál está apareciendo (`in`). */
  warp?: { at: string; phase: 'out' | 'in' };
  /** Habilidad que se está viendo: de dónde sale y, si se mueve algo, por dónde y a dónde. */
  fx?: { id: number; kind: FxKind; at: string; via?: string; to?: string };
  /** Cómo se anuncia cada destino, cuando no es una invocación. */
  targetLabel?: string;
  /** La loseta recién colocada: sus hexágonos y lo que estaba excavado antes. */
  dust?: { cells: readonly string[]; before: ReadonlySet<string> };
  move?: MoveView;
  /** Ruta que está recorriendo el escuadrón de su primer hexágono. */
  walk?: readonly string[];
  onArrive: () => void;
  /** Clic derecho sobre un hexágono con escuadrón, en la posición del puntero. */
  onMenu: (id: string, x: number, y: number) => void;
  summoned: ReadonlyMap<string, PlacedSquad>;
  /** Hexágonos resaltados como destino posible de una invocación. */
  targets: Targets;
  /** Con este aviso los destinos se pueden elegir; sin él solo se muestran. */
  onPick?: Dispatch<string>;
  /** Clic en un hexágono ocupado por Pokémon. */
  onInspect: Dispatch<string>;
  /** Hexágono del escuadrón marcado desde el panel o el mapa. */
  spotlight?: string;
  /** El marcado viene del panel: se anima para encontrarlo en el mapa. */
  beacon?: boolean;
  /** El puntero entró a un hexágono con escuadrón (o personaje), o salió (`null`). */
  onHover: Dispatch<string | null>;
}) {
  const players = usePlayers();
  const { cells, camps, tunnels, portals, bedrock } = map;
  const width = Math.sqrt(3) * SIZE * (map.cols + 0.5);
  const height = SIZE * (1.5 * map.rows + 0.5);
  const ownerColor = useOwnerColor();
  const numbers = portalNumbers(map);
  /** Escuadrón desplegado, y el hover que lo está por desplegar. */
  const [expanded, setExpanded] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const stopTimer = () => window.clearTimeout(timer.current);
  useEffect(() => stopTimer, []);

  const startHover = (id: string) => {
    stopTimer();
    if (picking || move || walk || placement || sizeOf(summoned.get(id)) < 2 || targets.create.length + targets.join.length > 0) return;
    timer.current = window.setTimeout(() => setExpanded(id), EXPAND_DELAY);
  };
  const walker = useRef<SVGGElement>(null);
  // De layout: la animación se quita antes de pintar al escuadrón ya en su destino.
  useLayoutEffect(() => {
    if (!walk) return;
    const at = (id: string) => toPixel(cells.find((cell) => key(cell) === id)!, SIZE);
    const start = at(walk[0]!);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Un solo ease para todo el recorrido, pasando por el centro de cada hexágono.
    const animation = walker.current!.animate(
      walk.map((id) => ({ transform: `translate(${at(id).x - start.x}px, ${at(id).y - start.y}px)` })),
      { duration: still ? 0 : 200 + 220 * (walk.length - 1), easing: 'ease-in-out', fill: 'forwards' },
    );
    animation.finished.then(onArrive, () => {});
    return () => animation.cancel();
  }, [walk]);

  /** Hay un escuadrón combinado con el huevo de `id`; al salir caminando, el huevo vuelve a verse entero. */
  const nesting = (id: string) => summoned.has(id) && walk?.[0] !== id;

  const open = picking ?? (move || walk || placement ? null : expanded);
  const ring = open ? summoned.get(open) : undefined;

  // Se sortea una vez por visita.
  const [variants] = useState(
    () => new Map(cells.map((cell) => [key(cell), { blocked: randomVariant(), path: randomVariant() }])),
  );

  return (
    <svg className="board" viewBox={`${(-Math.sqrt(3) * SIZE) / 2} ${-SIZE} ${width} ${height}`} width={width * ZOOM} height={height * ZOOM} aria-label="Tablero de muestra">
      <defs>
        <OutlineFilters />
        <CombatFilter />
        <filter id="portal-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {cells.map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const terrain = tunnels.has(id) ? 'path' : 'blocked';
        const file = portals.has(id) ? 'lake' : `${terrain}/${variants.get(id)![terrain]}`;
        return (
          <image
            key={id}
            className={bedrock.has(id) ? 'tile bedrock' : 'tile'}
            href={`${import.meta.env.BASE_URL}tiles/${file}.png`}
            x={x - TILE_SIDE / 2}
            y={y - TILE_SIDE / 2}
            width={TILE_SIDE}
            height={TILE_SIDE}
          />
        );
      })}
      {/* El tile de antes queda encima y se va desvaneciendo sobre el nuevo. */}
      {dust?.cells.filter((id) => (!portals.has(id) || map.opened?.has(id)) && dust.before.has(id) !== tunnels.has(id)).map((id) => {
        const { x, y } = toPixel(cells.find((cell) => key(cell) === id)!, SIZE);
        const terrain = dust.before.has(id) ? 'path' : 'blocked';
        return (
          <image
            key={id}
            className="tile fading"
            href={`${import.meta.env.BASE_URL}tiles/${terrain}/${variants.get(id)![terrain]}.png`}
            x={x - TILE_SIDE / 2}
            y={y - TILE_SIDE / 2}
            width={TILE_SIDE}
            height={TILE_SIDE}
            pointerEvents="none"
          />
        );
      })}
      {cells.filter((cell) => !portals.has(key(cell)) && (!camps.has(key(cell)) || summoned.has(key(cell)))).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        // Portales y campamentos no llegan acá; sin criatura ni personaje, el hexágono sirve para arrastrar.
        const free = !summoned.has(key(cell));
        const id = key(cell);
        const occupied = summoned.has(id);
        const inspect = occupied ? () => onInspect(id) : undefined;
        return (
          <polygon
            key={id}
            points={corners(x, y)}
            className={occupied ? 'cell occupied' : 'cell'}
            data-cell={id}
            data-free={free || undefined}
            role={occupied ? 'button' : undefined}
            tabIndex={occupied ? 0 : undefined}
            aria-label={occupied ? `Ver quién ocupa ${id}` : undefined}
            onClick={inspect}
            onContextMenu={
              occupied
                ? (e) => {
                    e.preventDefault();
                    onMenu(id, e.clientX, e.clientY);
                  }
                : undefined
            }
            onPointerEnter={() => {
              startHover(id);
              if (occupied) onHover(id);
            }}
            onPointerLeave={() => {
              stopTimer();
              onHover(null);
            }}
            onKeyDown={inspect && ((e) => (e.key === 'Enter' || e.key === ' ') && inspect())}
          />
        );
      })}
      {cells.filter((cell) => portals.has(key(cell))).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        const number = numbers.get(key(cell));
        const label = `Hexágono ${key(cell)}: portal de aparición${number ? ` ${number}` : ''}`;
        return (
          <g data-portal={key(cell)} key={key(cell)} role="img" aria-label={label}>
            <g className="portal-glow">
              <polygon points={corners(x, y)} className="halo" filter="url(#portal-blur)" />
              <polygon points={corners(x, y)} className="rim" />
            </g>
          </g>
        );
      })}
      {/* Con un escuadrón encima, el huevo se dibuja una sola vez: el chico de la esquina. */}
      {cells.filter((cell) => camps.has(key(cell)) && !nesting(key(cell))).map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        // Los huevos sin jugador quedan como parte del terreno, sin color.
        const player = players.find((other) => other.id === camps.get(id));
        return (
          <Egg
            key={id}
            label={player ? `Hexágono ${id}: huevo del ${player.name}` : `Hexágono ${id}: huevo sin dueño`}
            color={player?.colorId ?? 'neutro'}
            x={x}
            y={y}
            filter={`url(#outline-${player?.id ?? 'neutral'})`}
          />
        );
      })}
      {move &&
        cells.filter((cell) => !move.reachable.has(key(cell))).map((cell) => {
          const { x, y } = toPixel(cell, SIZE);
          return <polygon key={key(cell)} className="out-of-reach" points={corners(x, y)} />;
        })}
      {move &&
        move.path.length > 1 &&
        move.path.map((id, i) => {
          const { x, y } = toPixel(cells.find((cell) => key(cell) === id)!, SIZE);
          return (
            <image
              key={id}
              className="road"
              href={`${import.meta.env.BASE_URL}overlays/road/${roadFile(id, [move.path[i - 1], move.path[i + 1]])}.png`}
              x={x - TILE_SIDE / 2}
              y={y - TILE_SIDE / 2}
              width={TILE_SIDE}
              height={TILE_SIDE}
              transform={`rotate(30 ${x} ${y})`}
            />
          );
        })}
      {spotlight && (() => {
        const { x, y } = toPixel(cells.find((cell) => key(cell) === spotlight)!, SIZE);
        // Con el color del dueño y bien marcado: tiene que encontrarse de un vistazo.
        const { owner } = summoned.get(spotlight)!;
        return <polygon className="spotlight" points={corners(x, y)} style={{ stroke: ownerColor(owner) }} />;
      })()}
      {/* «Fear»: los hexágonos a los que chicos y medianos ajenos no pueden acercarse. */}
      {cells.filter((cell) => {
        const there = summoned.get(key(cell));
        return !!there?.fear && has(there, isDarkrai);
      }).flatMap((cell) =>
        neighbors(cell).filter((other) => cells.some((known) => key(known) === key(other))).map((other) => {
          const { x, y } = toPixel(other, SIZE);
          return <polygon key={`${key(cell)}-${key(other)}`} className="fear-cell" points={corners(x, y)} />;
        }),
      )}
      {/* Encima de todos los hexágonos para que ningún vecino tape a una criatura grande. */}
      {cells.filter((cell) => summoned.has(key(cell)))
        // El que camina va último, por encima de los que atraviesa.
        .sort((a, b) => Number(key(a) === walk?.[0]) - Number(key(b) === walk?.[0]))
        .map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const placed = summoned.get(id)!;
        const { squad, members, owner, task } = placed;
        const blocked = isBlocked(id, summoned);
        // Los neutrales no tienen turno: nunca se ven en gris.
        const done = owner !== 'neutral' && (owner !== turn || isDone(id, summoned));
        const names = unitsOf(placed).map((unit) => unit.name).join(', ');
        const label = owner === 'neutral' ? `Pokémon neutral en ${id}: ${names}` : `Escuadrón ${squad}${task ? ` (${task === 'excavar' ? 'excavando' : 'derrumbando'})` : ''}${blocked ? ' (bloqueado)' : ''} en ${id}: ${names}`;
        const figure = figureOf(trainersOf(placed));
        const face = faceOf(placed, faces);
        return (
          <g
            key={owner === 'neutral' ? id : `${owner}-${squad}`}
            ref={id === walk?.[0] ? walker : undefined}
            role="group"
            aria-label={label}
            visibility={ring && open === id ? 'hidden' : undefined}
          >
            {owner === 'neutral' && <title>{names}</title>}
            {/* En un portal no hay otro hexágono debajo del puntero: este permite ver su carta. */}
            {owner === 'neutral' && (
              <polygon
                points={corners(x, y)}
                className="cell occupied"
                role="button"
                tabIndex={0}
                aria-label={`Ver la carta de ${names}`}
                onClick={() => onInspect(id)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onInspect(id)}
              />
            )}
            {/* Sin un Pokémon elegido, con un entrenador el escuadrón se ve como él. */}
            <g className={warp?.at === id ? `warping ${warp.phase}` : isRock(id, map) ? 'buried' : undefined}>
            {!face && figure && owner !== 'neutral' ? (
              <Trainer key={figure} id={figure} x={x} y={y} player={owner} done={done} />
            ) : (
              <Token key={(face ?? largest(members)).dex} x={x} y={y} dex={(face ?? largest(members)).dex} owner={owner} done={done} art={(face ?? largest(members)).art} guardian={(face ?? largest(members)).guardian} />
            )}
            </g>
            {isConfused(placed) && (
              <text className="dizzy-mark" x={x + 10} y={y - 14}>
                ?
              </text>
            )}
          </g>
        );
      })}
      {/* El huevo no se va ni se tapa: con su escuadrón encima se ve chico, en una esquina. */}
      {cells.filter((cell) => camps.has(key(cell)) && nesting(key(cell))).map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const player = players.find((other) => other.id === camps.get(id));
        return (
          <g key={id} transform={`translate(${x - 9} ${y + 8}) scale(0.55) translate(${-x} ${-y})`} pointerEvents="none">
            <Egg
              label={`Hexágono ${id}: huevo combinado con su escuadrón`}
              color={player?.colorId ?? 'neutro'}
              x={x}
              y={y}
              filter={`url(#outline-${player?.id ?? 'neutral'})`}
            />
          </g>
        );
      })}
      {cells.filter((cell) => loot.has(key(cell))).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        return (
          <g key={key(cell)} data-loot={key(cell)}>
            <Loot x={x} y={y} covered={nesting(key(cell))} pile={loot.get(key(cell))!} onExamine={() => onExamine(key(cell))} />
          </g>
        );
      })}
      {/* Encima de las criaturas, para que el portal se siga identificando. */}
      {cells.filter((cell) => numbers.has(key(cell))).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        return (
          <image
            key={key(cell)}
            href={`${import.meta.env.BASE_URL}tiles/numbers/${numbers.get(key(cell))}.png`}
            x={x - NUMBER.width / 2}
            y={y + NUMBER.center - NUMBER.height / 2}
            width={NUMBER.width}
            height={NUMBER.height}
            pointerEvents="none"
          />
        );
      })}
      {cells.filter((cell) => summoned.get(key(cell))?.task).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        const { task, work } = summoned.get(key(cell))!;
        const Mark = task === 'excavar' ? Pickaxe : Rocks;
        return (
          <g key={key(cell)}>
            <Mark x={x} y={y} />
            <text className="work-left" x={x + 11} y={y - 11} aria-label={`Faltan ${work} tiempos`}>
              {work}
            </text>
          </g>
        );
      })}
      {warp && (() => {
        const { x, y } = toPixel(cells.find((cell) => key(cell) === warp.at)!, SIZE);
        const owner = summoned.get(warp.at)?.owner ?? turn;
        return <Warp key={`${warp.at}-${warp.phase}`} x={x} y={y} phase={warp.phase} color={ownerColor(owner)} />;
      })()}
      {dust?.cells.map((id) => {
        const { x, y } = toPixel(cells.find((cell) => key(cell) === id)!, SIZE);
        return <Dust key={id} x={x} y={y} />;
      })}
      {fx && (() => {
        const point = (id: string) => toPixel(cells.find((cell) => key(cell) === id)!, SIZE);
        return <AbilityFx key={fx.id} kind={fx.kind} at={point(fx.at)} via={fx.via ? point(fx.via) : undefined} to={fx.to ? point(fx.to) : undefined} />;
      })()}
      {/* Un solo icono por combate, a mitad de camino entre los dos. */}
      {combatPairs(summoned)
        .filter((pair) => !pair.includes(walk?.[0] ?? '') && !pair.includes(warp?.at ?? ''))
        .map((pair) => {
          const [a, b] = pair.map((id) => toPixel(cells.find((cell) => key(cell) === id)!, SIZE));
          return <Combat key={pair.join('|')} x={(a!.x + b!.x) / 2} y={(a!.y + b!.y) / 2} />;
        })}
      {beacon && spotlight && (() => {
        const { x, y } = toPixel(cells.find((cell) => key(cell) === spotlight)!, SIZE);
        const { owner, squad } = summoned.get(spotlight)!;
        const color = ownerColor(owner);
        return (
          <g key={spotlight} className="beacon" transform={`translate(${x} ${y})`} aria-hidden="true">
            {/* Ondas que salen del hexágono y, encima, un marcador que rebota con el número de escuadrón. */}
            {[0, 0.5].map((delay) => (
              <circle key={delay} className="ripple" r={SIZE} stroke={color} style={{ animationDelay: `${delay}s` }} />
            ))}
            <g className="pin">
              <image
                href={`${import.meta.env.BASE_URL}overlays/marker-${players.find((other) => other.id === owner)!.colorId}.png`}
                x={-PIN.width / 2}
                y={PIN.tip - PIN.height}
                width={PIN.width}
                height={PIN.height}
              />
              {/* La cabeza redonda del marcador está en su tercio superior. */}
              <text y={PIN.tip - PIN.height * 0.65}>{squad}</text>
            </g>
          </g>
        );
      })()}
      {cells.map((cell) => {
        const id = key(cell);
        const joins = targets.join.includes(id);
        if (!joins && !targets.create.includes(id)) return null;
        const { x, y } = toPixel(cell, SIZE);
        const label = targetLabel ? `${targetLabel} ${id}` : joins ? `Sumar al escuadrón ${summoned.get(id)?.squad ?? 'E'}` : `Nuevo escuadrón en ${id}`;
        return (
          <polygon
            key={id}
            data-spot={id}
            points={corners(x, y)}
            className={`target${joins ? ' join' : ''}${onPick ? ' pickable' : ''}`}
            role={onPick && 'button'}
            tabIndex={onPick && 0}
            aria-label={onPick && label}
            onClick={onPick && (() => onPick(id))}
            onKeyDown={onPick && ((e) => (e.key === 'Enter' || e.key === ' ') && onPick(id))}
          >
            <title>{label}</title>
          </polygon>
        );
      })}
      {/* Al mover, el puntero elige destino: lo inalcanzable sigue sirviendo para arrastrar el mapa. */}
      {move &&
        cells.map((cell) => {
          const id = key(cell);
          const { x, y } = toPixel(cell, SIZE);
          const open = move.reachable.has(id);
          return (
            <polygon
              key={id}
              className={open ? 'move-cell open' : 'move-cell'}
              data-hex={id}
              data-free={!open || undefined}
              points={corners(x, y)}
              onPointerEnter={open ? () => move.onHover(id) : undefined}
              onClick={open ? () => move.onPick(id) : undefined}
            />
          );
        })}
      {placement && (
        <g onContextMenu={(e) => {
          e.preventDefault();
          placement.onRotate();
        }}>
          {cells.map((cell) => {
            const id = key(cell);
            const { x, y } = toPixel(cell, SIZE);
            const anchor = placement.anchors.has(id);
            const inside = placement.cells.includes(id);
            return (
              <g key={id}>
                <polygon
                  className={`placement ${placement.task}${anchor ? ' anchor' : ''}${inside ? ' inside' : ''}`}
                  points={corners(x, y)}
                  data-anchor={anchor ? id : undefined}
                  data-free={!anchor || undefined}
                  role={anchor ? 'button' : undefined}
                  tabIndex={anchor ? 0 : undefined}
                  aria-label={anchor ? `Colocar la forma desde ${id}` : undefined}
                  onPointerEnter={anchor ? () => placement.onHover(id) : undefined}
                  onFocus={anchor ? () => placement.onHover(id) : undefined}
                  onClick={anchor ? () => placement.onPick(id) : undefined}
                  onKeyDown={anchor ? (e) => (e.key === 'Enter' || e.key === ' ') && placement.onPick(id) : undefined}
                />
                {placement.starts.includes(id) && <circle className="start-dot" cx={x} cy={y} r={4} />}
                {placement.portal === id && (
                  <path className="new-portal-mark" d={`M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14`} />
                )}
              </g>
            );
          })}
        </g>
      )}
      {/* Último en el dibujo: en SVG eso lo pone por encima de todo. */}
      {ring && (() => {
        const id = open!;
        // Un neutral es una sola criatura: nunca se despliega en ronda.
        const owner = ring.owner as PlayerId;
        const { x, y } = toPixel(cells.find((cell) => key(cell) === id)!, SIZE);
        const trainers = trainersOf(ring);
        const done = ring.owner !== turn || isDone(id, summoned);
        const all = [
          ...trainers.map((trainer) => <Trainer x={0} y={0} player={owner} id={trainer} done={done} plain />),
          ...ring.members.map((member) => <Token x={0} y={0} dex={member.dex} owner={ring.owner} done={done} art={member.art} plain />),
        ].map((figure, index) => ({ figure, index, name: unitsOf(ring)[index]!.name }));
        // Al separar se muestran solo las figuras que pueden irse (el E no se queda sin entrenador).
        const figures = picking
          ? all.filter(({ index }) => {
              const { create, join } = splitTargets(id, index, summoned, map);
              return create.length + join.length > 0;
            })
          : all;
        const radius = ringRadius(figures.length);
        /** Quién representa hoy al escuadrón: el elegido o, si no, el de siempre. */
        const shown = faceOf(ring, faces) ?? (trainers.length ? undefined : largest(ring.members));
        const isShown = (index: number) =>
          shown ? ring.members[index - trainers.length] === shown : index < trainers.length;
        /** Solo se elige en los escuadrones propios que lo admiten. */
        const own = ring.owner === turn && canChooseFace(ring);
        const inspect = () => {
          setExpanded(null);
          onInspect(id);
        };
        return (
          <g
            className="squad-ring"
            transform={`translate(${x} ${y})`}
            onPointerEnter={() => onHover(id)}
            onPointerLeave={() => {
              setExpanded(null);
              onHover(null);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              if (picking) return;
              setExpanded(null);
              onMenu(id, e.clientX, e.clientY);
            }}
          >
            {/* Fondo que además mantiene el hover mientras el puntero recorre la ronda. */}
            <circle r={radius + 20} stroke={ownerColor(ring.owner)} />
            {figures.map(({ figure, ...member }, i) => {
              const angle = (2 * Math.PI * i) / figures.length - Math.PI / 2;
              const choose = picking
                ? () => onPickMember(member.index)
                : own
                  ? () => onPickFace(id, member.name)
                  : undefined;
              const current = !picking && own && isShown(member.index);
              return (
                <g
                  key={i}
                  className={`ring-member${choose ? ' choosable' : ''}${current ? ' current' : ''}`}
                  style={{ transform: `translate(${radius * Math.cos(angle)}px, ${radius * Math.sin(angle)}px)` }}
                  role={choose && 'button'}
                  tabIndex={choose && 0}
                  aria-label={choose && (picking ? `Separar a ${member.name}` : `Mostrar a ${member.name} en el mapa`)}
                  aria-pressed={choose && !picking ? current : undefined}
                  onClick={choose}
                  onKeyDown={choose && ((e) => (e.key === 'Enter' || e.key === ' ') && choose())}
                >
                  {choose && <circle className="hit" r={15} />}
                  {figure}
                </g>
              );
            })}
            {!picking && (
              <g
                className="ring-eye"
                role="button"
                tabIndex={0}
                aria-label="Ver el escuadrón"
                onClick={inspect}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inspect()}
              >
                <title>Ver el escuadrón</title>
                <circle r={9} />
                <path d="M -6 0 Q 0 -6.5 6 0 Q 0 6.5 -6 0 Z" />
                <circle className="pupil" r={1.8} />
              </g>
            )}
          </g>
        );
      })()}
    </svg>
  );
}
