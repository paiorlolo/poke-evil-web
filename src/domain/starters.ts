import type { PokemonCard, Stat } from './cards';

/** Los starters no son de ningún mazo: no se pueden entregar por un recurso. */
function starter(name: string, dex: number, stats: Record<Stat, number>): PokemonCard {
  return {
    name,
    dex,
    movement: 3,
    items: 1,
    uses: 1,
    magic: true,
    dig: 1,
    size: 'chico',
    stats,
    cost: { pokeball: 1, superball: 1, ultraball: 1 },
    keywords: ['Ingenuo', 'Pícaro', 'Alegre'],
  };
}

export const STARTERS: readonly PokemonCard[] = [
  starter('Eevee', 133, { atq: 4, vit: 5, defEsp: 4, vel: 3, def: 2, atqEsp: 1 }),
  starter('Jolteon', 135, { atq: 3, vit: 4, defEsp: 3, vel: 1, def: 2, atqEsp: 6 }),
  starter('Flareon', 136, { atq: 3, vit: 4, defEsp: 3, vel: 1, def: 2, atqEsp: 6 }),
  starter('Vaporeon', 134, { atq: 1, vit: 7, defEsp: 4, vel: 1, def: 3, atqEsp: 3 }),
];
