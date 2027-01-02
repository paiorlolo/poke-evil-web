import type { Stat } from './cards';
import type { Unit } from './trainer';

/** Un escuadrón actúa como un solo Pokémon: estos son sus atributos combinados. */
export interface Combined {
  movement: number;
  items?: number;
  uses?: number;
  dig?: number;
  /** Alcance del ataque a rango. */
  ranged?: number;
  /** Alcance de la magia a distancia. */
  casting?: number;
  magic: boolean;
  stats: Record<Stat, number>;
  keywords: readonly string[];
}

const STAT_IDS: readonly Stat[] = ['atq', 'vit', 'defEsp', 'vel', 'def', 'atqEsp'];

const defined = (values: (number | undefined)[]) => values.filter((value) => value !== undefined);
const sum = (values: (number | undefined)[]) =>
  defined(values).length ? defined(values).reduce((total, value) => total + value, 0) : undefined;
const max = (values: (number | undefined)[]) => (defined(values).length ? Math.max(...defined(values)) : undefined);

/** `members` no puede estar vacío. Las reglas están en `md/GAME_VISION.md`. */
export function combine(members: readonly Unit[]): Combined {
  const reach = (kind: 'rango' | 'magia') =>
    max(members.map(({ reach }) => (reach?.kind === kind ? reach.range : undefined)));

  // Lo que no camina (el huevo) no frena: se queda donde está.
  const walkers = members.map((member) => member.movement).filter((movement) => movement > 0);

  return {
    movement: walkers.length ? Math.min(...walkers) : 0,
    items: sum(members.map((member) => member.items)),
    uses: sum(members.map((member) => member.uses)),
    dig: sum(members.map((member) => member.dig)),
    ranged: reach('rango'),
    casting: reach('magia'),
    magic: members.some((member) => member.magic),
    stats: Object.fromEntries(
      STAT_IDS.map((stat) => [stat, members.reduce((total, member) => total + member.stats[stat], 0)]),
    ) as Record<Stat, number>,
    keywords: [...new Set(members.flatMap((member) => member.keywords))],
  };
}
