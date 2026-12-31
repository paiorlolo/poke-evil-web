import { fromOffset, type Hex } from './hex';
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
  lakes: ReadonlySet<string>;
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
    lakes: ids('L'),
    camps: new Map(where('1234').map(({ id, letter }) => [id, `p${letter}` as PlayerId])),
    trainers: new Map(trainers.map(([col, row, player]) => [key(fromOffset(col, row)), player])),
  };
}

export const THREE_PLAYER_MAP: GameMap = parseMap(THREE_PLAYER_ROWS, TRAINER_SPOTS_3);

export const FOUR_PLAYER_MAP: GameMap = parseMap(FOUR_PLAYER_ROWS, TRAINER_SPOTS_4);

export const TWO_PLAYER_MAP: GameMap = parseMap(TWO_PLAYER_ROWS, TRAINER_SPOTS_2);

export const mapFor = (players: number): GameMap =>
  players === 2 ? TWO_PLAYER_MAP : players === 3 ? THREE_PLAYER_MAP : FOUR_PLAYER_MAP;
