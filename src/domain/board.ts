import { distance, fromOffset, line, type Hex } from './hex';
import type { PlayerId } from './players';

export const COLS = 21;
export const ROWS = 13;
export const CREATURES = 50;

export const key = ({ q, r }: Hex) => `${q},${r}`;

export const CELLS: Hex[] = Array.from({ length: ROWS }, (_, row) =>
  Array.from({ length: COLS }, (_, col) => fromOffset(col, row)),
).flat();

const CENTER = fromOffset(10, 6);

/** Cámaras unidas a la caverna central. Las de `lake` tienen un lago en el medio. */
const CHAMBERS = [
  { col: 3, row: 3, radius: 2, lake: false },
  { col: 16, row: 2, radius: 2, lake: false },
  { col: 17, row: 9, radius: 2, lake: false },
  { col: 9, row: 1, radius: 1, lake: true },
  { col: 3, row: 10, radius: 1, lake: true },
  { col: 11, row: 11, radius: 1, lake: true },
];

/** Lagos: no son transitables y no se cavan ni se rellenan. */
export const LAKES: ReadonlySet<string> = new Set(
  CHAMBERS.filter((chamber) => chamber.lake).map(({ col, row }) => key(fromOffset(col, row))),
);

/** Campamentos (fogatas) de cada jugador: son camino fijo y no tienen criatura. */
export const CAMPS: ReadonlyMap<string, PlayerId> = new Map(
  (
    [
      [2, 3, 'p1'],
      [16, 3, 'p2'],
      [17, 9, 'p3'],
      [2, 11, 'p4'],
    ] as const
  ).map(([col, row, player]) => [key(fromOffset(col, row)), player]),
);

/** Personaje de cada jugador, en un túnel libre junto a su campamento. */
export const TRAINERS: ReadonlyMap<string, PlayerId> = new Map(
  (
    [
      [3, 3, 'p1'],
      [15, 3, 'p2'],
      [16, 9, 'p3'],
      [3, 11, 'p4'],
    ] as const
  ).map(([col, row, player]) => [key(fromOffset(col, row)), player]),
);

function initialTunnels(): Set<string> {
  const open = new Set<string>();
  const dig = (center: Hex, radius: number) => {
    for (const cell of CELLS) if (distance(cell, center) <= radius) open.add(key(cell));
  };
  dig(CENTER, 2);
  for (const chamber of CHAMBERS) {
    const middle = fromOffset(chamber.col, chamber.row);
    for (const step of line(CENTER, middle)) open.add(key(step));
    dig(middle, chamber.radius);
    if (chamber.lake) open.delete(key(middle));
  }
  return open;
}

export const INITIAL_TUNNELS = initialTunnels();

/** Criaturas de muestra (Pokédex 1 a 50) repartidas por los túneles, salvo donde hay un campamento. */
export const INITIAL_CREATURES: ReadonlyMap<string, number> = (() => {
  const open = CELLS.map(key).filter((id) => INITIAL_TUNNELS.has(id));
  const creatures = new Map(
    Array.from({ length: CREATURES }, (_, i) => [
      open[Math.floor((i * open.length) / CREATURES)]!,
      i + 1,
    ]),
  );
  // Se quitan después de repartir para que el resto no cambie de lugar.
  for (const id of [...CAMPS.keys(), ...TRAINERS.keys()]) creatures.delete(id);
  return creatures;
})();
