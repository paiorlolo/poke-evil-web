import { Pickaxe } from './Pickaxe';
import { Rocks } from './Rocks';
import { useEffect, useRef, useState, type Dispatch, useLayoutEffect } from 'react';
import { key, type GameMap } from '../domain/board';
import { trainersOf, unitsOf, type PlacedSquad, type Targets } from '../domain/summon';
import { splitTargets } from '../domain/move';
import { largest } from '../domain/squads';
import { toPixel, type Hex } from '../domain/hex';
import { OutlineFilters } from './Outlines';
import { useOwnerColor, usePlayers } from '../ui/players';
import { Token } from './Token';
import { figureOf, Trainer } from './Trainer';

const SIZE = 20;
/** Cada tile es un cuadrado de 840px cuyo hexágono mide 628px de ancho. */
const TILE_SIDE = (Math.sqrt(3) * SIZE * 840) / 628;
const TILE_VARIANTS = 10;
/** Píxeles de pantalla por unidad del tablero: fija el tamaño de los hexágonos aunque el tablero crezca. */
const ZOOM = 1.93;

/** Vértices de un hexágono con la punta hacia arriba. */
function corners(cx: number, cy: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return `${cx + (SIZE - 0.5) * Math.cos(angle)},${cy + (SIZE - 0.5) * Math.sin(angle)}`;
  }).join(' ');
}

const CAMP_SIDE = 28;

/** El arte de los huevos es de terceros (`public/eggs/`, fuera de git): solo se pide en desarrollo. */
const LOCAL_EGGS = import.meta.env.DEV;

/** El huevo que protege cada jugador, con las manchas de su color. Sin la imagen, queda la fogata. */
function Egg({ label, color, x, y, filter }: { label: string; color: string; x: number; y: number; filter: string }) {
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

/** Muestra de la portada: montaña (no transitable), pradera, lagos y campamentos. */
export function HomeBoard({
  map,
  summoned,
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
}: {
  map: GameMap;
  /** Escuadrón abierto en círculo para elegir cuál de sus Pokémon se separa. */
  picking?: string;
  onPickMember: Dispatch<number>;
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
  const { cells, camps, tunnels, lakes, bedrock } = map;
  const width = Math.sqrt(3) * SIZE * (map.cols + 0.5);
  const height = SIZE * (1.5 * map.rows + 0.5);
  const ownerColor = useOwnerColor();
  /** Escuadrón desplegado, y el hover que lo está por desplegar. */
  const [expanded, setExpanded] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const stopTimer = () => window.clearTimeout(timer.current);
  useEffect(() => stopTimer, []);

  const startHover = (id: string) => {
    stopTimer();
    if (picking || move || walk || sizeOf(summoned.get(id)) < 2 || targets.create.length + targets.join.length > 0) return;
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

  const open = picking ?? (move || walk ? null : expanded);
  const ring = open ? summoned.get(open) : undefined;

  // Se sortea una vez por visita.
  const [variants] = useState(
    () => new Map(cells.map((cell) => [key(cell), { blocked: randomVariant(), path: randomVariant() }])),
  );

  return (
    <svg className="board" viewBox={`${(-Math.sqrt(3) * SIZE) / 2} ${-SIZE} ${width} ${height}`} width={width * ZOOM} height={height * ZOOM} aria-label="Tablero de muestra">
      <defs>
        <OutlineFilters />
        <filter id="lake-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {cells.map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const terrain = tunnels.has(id) ? 'path' : 'blocked';
        const file = lakes.has(id) ? 'lake' : `${terrain}/${variants.get(id)![terrain]}`;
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
      {cells.filter((cell) => !lakes.has(key(cell)) && !camps.has(key(cell))).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        // Lagos y campamentos no llegan acá; sin criatura ni personaje, el hexágono sirve para arrastrar.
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
      {cells.filter((cell) => lakes.has(key(cell))).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        return (
          <g key={key(cell)} className="lake-glow" role="img" aria-label={`Hexágono ${key(cell)}: lago`}>
            <polygon points={corners(x, y)} className="halo" filter="url(#lake-blur)" />
            <polygon points={corners(x, y)} className="rim" />
          </g>
        );
      })}
      {cells.filter((cell) => camps.has(key(cell))).map((cell) => {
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
      {/* Encima de todos los hexágonos para que ningún vecino tape a una criatura grande. */}
      {cells.filter((cell) => summoned.has(key(cell)))
        // El que camina va último, por encima de los que atraviesa.
        .sort((a, b) => Number(key(a) === walk?.[0]) - Number(key(b) === walk?.[0]))
        .map((cell) => {
        const id = key(cell);
        const { x, y } = toPixel(cell, SIZE);
        const placed = summoned.get(id)!;
        const { squad, members, owner, task } = placed;
        const names = unitsOf(placed).map((unit) => unit.name).join(', ');
        const label = `Escuadrón ${squad}${task ? ` (${task === 'excavar' ? 'excavando' : 'derrumbando'})` : ''} en ${id}: ${names}`;
        const figure = figureOf(trainersOf(placed));
        return (
          <g
            key={`${owner}-${squad}`}
            ref={id === walk?.[0] ? walker : undefined}
            role="group"
            aria-label={label}
            visibility={ring && open === id ? 'hidden' : undefined}
          >
            {/* Con un entrenador, el escuadrón se ve como él. */}
            {figure ? (
              <Trainer key={figure} id={figure} x={x} y={y} player={owner} />
            ) : (
              <Token x={x} y={y} dex={largest(members).dex} owner={owner} />
            )}
          </g>
        );
      })}
      {cells.filter((cell) => summoned.get(key(cell))?.task).map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        const Mark = summoned.get(key(cell))!.task === 'excavar' ? Pickaxe : Rocks;
        return <Mark key={key(cell)} x={x} y={y} />;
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
        const label = joins ? `Sumar al escuadrón ${summoned.get(id)?.squad ?? 'E'}` : `Nuevo escuadrón en ${id}`;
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
      {/* Último en el dibujo: en SVG eso lo pone por encima de todo. */}
      {ring && (() => {
        const id = open!;
        const { x, y } = toPixel(cells.find((cell) => key(cell) === id)!, SIZE);
        const trainers = trainersOf(ring);
        const all = [
          ...trainers.map((trainer) => <Trainer x={0} y={0} player={ring.owner} id={trainer} />),
          ...ring.members.map((member) => <Token x={0} y={0} dex={member.dex} owner={ring.owner} />),
        ].map((figure, index) => ({ figure, index, name: unitsOf(ring)[index]!.name }));
        // Al separar se muestran solo las figuras que pueden irse (el E no se queda sin entrenador).
        const figures = picking
          ? all.filter(({ index }) => {
              const { create, join } = splitTargets(id, index, summoned, map);
              return create.length + join.length > 0;
            })
          : all;
        const radius = ringRadius(figures.length);
        return (
          <g
            className="squad-ring"
            transform={`translate(${x} ${y})`}
            onPointerEnter={() => onHover(id)}
            onPointerLeave={() => {
              setExpanded(null);
              onHover(null);
            }}
            onClick={() => {
              if (picking) return;
              setExpanded(null);
              onInspect(id);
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
              const choose = picking ? () => onPickMember(member.index) : undefined;
              return (
                <g
                  key={i}
                  className={choose ? 'ring-member choosable' : 'ring-member'}
                  style={{ transform: `translate(${radius * Math.cos(angle)}px, ${radius * Math.sin(angle)}px)` }}
                  role={choose && 'button'}
                  tabIndex={choose && 0}
                  aria-label={choose && `Separar a ${member.name}`}
                  onClick={choose}
                  onKeyDown={choose && ((e) => (e.key === 'Enter' || e.key === ' ') && choose())}
                >
                  {choose && <circle className="hit" r={15} />}
                  {figure}
                </g>
              );
            })}
          </g>
        );
      })()}
    </svg>
  );
}
