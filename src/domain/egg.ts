/** El Huevo Pokémon de cada jugador: reglas en `md/GAME_VISION.md`. */
import type { GameMap } from './board';
import type { PokemonCard } from './cards';
import type { Owner, PlayerColor } from './players';

/**
 * La carta del huevo. No es de ningún mazo (marco negro, como los starters) y no hace nada: sin movimiento,
 * carga, ataques ni tags. Nunca es integrante de un escuadrón: está fijo en su hexágono y se combina con el
 * escuadrón propio que se para encima.
 */
export const eggCard = (color: PlayerColor): PokemonCard => ({
  name: 'Huevo Pokémon',
  dex: 0,
  art: `eggs/${color}.png`,
  size: 'infimo',
  movement: 0,
  stats: { atq: 5, vit: 5, defEsp: 5, vel: 5, def: 5, atqEsp: 5 },
  cost: {},
  noCost: true,
  keywords: [],
});

/** Si el hexágono `spot` es el del huevo de `owner`. */
export const onOwnEgg = (spot: string, owner: Owner, map: GameMap) => map.camps.get(spot) === owner;
