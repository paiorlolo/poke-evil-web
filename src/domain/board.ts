import { fromOffset, toPixel, type Hex } from './hex';
import type { PlayerId } from './players';
import { FOUR_PLAYER_ROWS, THREE_PLAYER_ROWS, TWO_PLAYER_ROWS } from './mapDrawings';

export const key = ({ q, r }: Hex) => `${q},${r}`;

const rectangle = (cols: number, rows: number): Hex[] =>
  Array.from({ length: rows }, (_, row) => Array.from({ length: cols }, (_, col) => fromOffset(col, row))).flat();

const TRAINER_SPOTS_2 = [
  [2, 11, 'p1'],
  [21, 9, 'p3'],
] as const;

const TRAINER_SPOTS_4 = [
  [4, 14, 'p1'],
  [17, 2, 'p2'],
  [21, 15, 'p3'],
  [7, 23, 'p4'],
] as const;

const TRAINER_SPOTS_3 = [
  [7, 4, 'p1'],
  [21, 14, 'p2'],
  [7, 22, 'p3'],
] as const;

/** El terreno con el que empieza una partida. */
export interface GameMap {
  cols: number;
  rows: number;
  cells: readonly Hex[];
  /** Lo excavado. */
  tunnels: ReadonlySet<string>;
  /** Montaña que nunca se excava ni se derrumba. */
  bedrock: ReadonlySet<string>;
  /** Portales de aparición: se atraviesan al moverse, pero nadie se queda encima. */
  portals: ReadonlySet<string>;
  /** Los de `portals` abiertos al excavar: no llevan número. */
  opened?: ReadonlySet<string>;
  camps: ReadonlyMap<string, PlayerId>;
  /** Dónde empieza cada personaje. */
  trainers: ReadonlyMap<string, PlayerId>;
}

/** Arma un mapa dibujado como texto (ver `mapDrawings.ts`); `trainers` en columna y fila. */
function parseMap(drawing: readonly string[], trainers: readonly (readonly [number, number, PlayerId])[]): GameMap {
  const rows = drawing.length;
  const cols = drawing[0]!.length;
  const where = (letters: string) =>
    drawing.flatMap((line, row) =>
      [...line].flatMap((letter, col) => (letters.includes(letter) ? [{ id: key(fromOffset(col, row)), letter }] : [])),
    );
  const ids = (letters: string) => new Set(where(letters).map(({ id }) => id));
  return {
    cols,
    rows,
    cells: rectangle(cols, rows),
    // Las fogatas están sobre terreno transitable.
    tunnels: ids('o1234'),
    bedrock: ids('#'),
    portals: ids('L'),
    camps: new Map(where('1234').map(({ id, letter }) => [id, `p${letter}` as PlayerId])),
    trainers: new Map(trainers.map(([col, row, player]) => [key(fromOffset(col, row)), player])),
  };
}

export const THREE_PLAYER_MAP: GameMap = parseMap(THREE_PLAYER_ROWS, TRAINER_SPOTS_3);

export const FOUR_PLAYER_MAP: GameMap = parseMap(FOUR_PLAYER_ROWS, TRAINER_SPOTS_4);

export const TWO_PLAYER_MAP: GameMap = parseMap(TWO_PLAYER_ROWS, TRAINER_SPOTS_2);

/**
 * Número de cada portal de aparición; ni el central ni los abiertos al excavar llevan. El 1 es el más cercano a la fogata del primer
 * jugador y siguen en sentido horario. Con dos igual de cerca, es el primero en ese sentido desde la fogata.
 */
export function portalNumbers(map: GameMap): ReadonlyMap<string, number> {
  const original = (id: string) => map.portals.has(id) && !map.opened?.has(id);
  const portals = map.cells.filter((cell) => original(key(cell))).map((cell) => ({ id: key(cell), ...toPixel(cell, 1) }));
  const camp = map.cells.find((cell) => map.camps.get(key(cell)) === 'p1');
  if (!camp || portals.length < 2) return new Map();
  const home = toPixel(camp, 1);
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const middle = { x: mean(portals.map((p) => p.x)), y: mean(portals.map((p) => p.y)) };
  const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  const center = portals.reduce((best, p) => (distance(p, middle) < distance(best, middle) ? p : best));
  // Con la y hacia abajo, el ángulo crece en sentido horario.
  const angle = (p: { x: number; y: number }) => Math.atan2(p.y - center.y, p.x - center.x);
  const clockwise = (from: number, to: number) => (to - from + 2 * Math.PI) % (2 * Math.PI);
  const outer = portals.filter((p) => p !== center);
  const first = [...outer].sort((a, b) => {
    const gap = distance(a, home) - distance(b, home);
    return Math.abs(gap) > 1e-6 ? gap : clockwise(angle(home), angle(a)) - clockwise(angle(home), angle(b));
  })[0]!;
  const start = angle(first);
  outer.sort((a, b) => clockwise(start, angle(a)) - clockwise(start, angle(b)));
  return new Map(outer.map((p, i) => [p.id, i + 1]));
}

export const mapFor = (players: number): GameMap =>
  players === 2 ? TWO_PLAYER_MAP : players === 3 ? THREE_PLAYER_MAP : FOUR_PLAYER_MAP;
