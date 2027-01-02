import type { PokemonCard } from './cards';

/** Lo que aporta una figura a su escuadrón: un Pokémon o el personaje (ver `characters.ts`). */
export type Unit = Pick<
  PokemonCard,
  'name' | 'size' | 'movement' | 'items' | 'uses' | 'reach' | 'magic' | 'dig' | 'stats' | 'keywords'
> &
  Partial<Pick<PokemonCard, 'deck' | 'ability' | 'art' | 'region'>>;
