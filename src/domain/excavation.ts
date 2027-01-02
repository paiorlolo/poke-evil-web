/** Excavar y derrumbar: tiempos de trabajo, formas y dónde se pueden colocar. Referencia en `md/EXCAVATION.md`. */
import { key, type GameMap } from './board';
import { combine } from './combine';
import { neighbors, type Hex } from './hex';
import { unitsOf, type PlacedSquad, type Task } from './summon';

/** Tiempos con los que empieza un trabajo. */
export const WORK = 3;
/** Con este poder de excavación se completa en el mismo turno en que se empieza. */
export const INSTANT_DIG = 4;

export interface Shape {
  name: string;
  cells: readonly Hex[];
  /** Puntos iniciales (los rojos): índices de `cells`. */
  starts: readonly number[];
  /** Índice de `cells` donde, al excavar, se abre un portal de aparición nuevo. */
  portal?: number;
}

const shape = (
  name: string,
  cells: readonly (readonly [number, number])[],
  starts: readonly number[],
  portal?: number,
): Shape => ({
  name,
  cells: cells.map(([q, r]) => ({ q, r })),
  starts,
  portal,
});
const all = (count: number) => Array.from({ length: count }, (_, i) => i);

export const SHAPES: readonly Shape[] = [
  shape('Túnel', [[0, 0], [0, 1], [0, 2]], [0, 2]),
  shape('Gruta', [[0, 0], [-1, 1], [0, 1]], all(3)),
  shape('Recodo', [[0, 0], [1, 0], [1, 1]], all(3)),
  shape('Antecámara', [[0, 0], [1, 0], [0, 1], [1, 1]], all(4)),
  shape('Sala del trono', [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2]], [0, 1, 2, 4, 5, 6], 3),
  shape('Sagrario', [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2], [1, 2], [-1, 3], [0, 3]], [0, 9], 6),
  shape('Gran Corredor', [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]], [0, 5]),
  shape('Templo', [[0, 0], [0, 1], [1, 1], [-1, 2], [0, 2], [1, 2], [-1, 3], [0, 3], [1, 3], [-1, 4], [0, 4], [0, 5]], [0, 11], 7),
];

export const randomShape = (random: () => number = Math.random) => SHAPES[Math.floor(random() * SHAPES.length)]!;

/**
 * El escuadrón trabaja un turno en `task`. Empezar deja `WORK` tiempos (o lo completa en el acto con mucho
 * poder); repetir la misma acción les resta su poder. Al completarse queda sin trabajo y `done` es verdadero.
 */
export function work(squad: PlacedSquad, task: Task): { squad: PlacedSquad; done: boolean } {
  const power = combine(unitsOf(squad)).dig ?? 0;
  const left = squad.task === task ? (squad.work ?? WORK) - power : power >= INSTANT_DIG ? 0 : WORK;
  const { task: _, work: __, ...rest } = squad;
  const done = left <= 0;
  return { squad: { ...rest, acted: true, ...(!done && { task, work: left }) }, done };
}

/** Un sexto de vuelta alrededor del origen. */
const turn = ({ q, r }: Hex): Hex => ({ q: -r, r: q + r });

export interface Placement {
  /** Hexágono junto al escuadrón donde cae un punto inicial. */
  anchor: string;
  cells: readonly string[];
  /** Cuáles de `cells` son puntos iniciales. */
  starts: readonly string[];
  /** Dónde queda el portal nuevo, si la forma trae uno y se está excavando. */
  portal?: string;
}

/**
 * Todas las formas de apoyar `shape`, girada, con un punto inicial junto al escuadrón de `spot`: sobre montaña
 * al excavar y sobre terreno excavado al derrumbar. Excavando no se toca la roca indestructible; derrumbando,
 * ni portales ni huevos. El portal nuevo no puede caer sobre un huevo ni sobre un hexágono de `occupied`.
 */
export function placements(
  shape: Shape,
  spot: string,
  task: Task,
  map: GameMap,
  occupied: ReadonlySet<string> | ReadonlyMap<string, unknown> = new Set<string>(),
  /** Dónde puede caer el punto inicial, cuando no es junto al escuadrón (eventos). */
  at?: readonly string[],
): Placement[] {
  const board = new Set(map.cells.map(key));
  const [q, r] = spot.split(',').map(Number) as [number, number];
  const forbidden = (id: string) =>
    !board.has(id) || (task === 'excavar' ? map.bedrock.has(id) : map.portals.has(id) || map.camps.has(id));
  const anchors = (at ?? neighbors({ q, r }).map(key))
    .filter((id) => !forbidden(id) && map.tunnels.has(id) === (task === 'derrumbar') && !map.portals.has(id));

  const found = new Map<string, Placement>();
  let cells = shape.cells;
  for (let rotation = 0; rotation < 6; rotation++) {
    for (const anchor of anchors) {
      const [aq, ar] = anchor.split(',').map(Number) as [number, number];
      for (const start of shape.starts) {
        const from = cells[start]!;
        const moved = cells.map((cell) => key({ q: cell.q - from.q + aq, r: cell.r - from.r + ar }));
        if (moved.some(forbidden)) continue;
        const starts = shape.starts.map((i) => moved[i]!);
        const portal = task === 'excavar' && shape.portal !== undefined ? moved[shape.portal]! : undefined;
        if (portal && (map.camps.has(portal) || occupied.has(portal))) continue;
        // El portal distingue dos apoyos que cubren los mismos hexágonos.
        found.set(`${anchor}|${[...moved].sort().join(' ')}|${portal}`, { anchor, cells: moved, starts, portal });
      }
    }
    cells = cells.map(turn);
  }
  return [...found.values()];
}

/** Lo excavado pasa a ser transitable y lo derrumbado, montaña. */
export function reshape(tunnels: ReadonlySet<string>, cells: readonly string[], task: Task): Set<string> {
  const result = new Set(tunnels);
  for (const id of cells) {
    if (task === 'excavar') result.add(id);
    else result.delete(id);
  }
  return result;
}
