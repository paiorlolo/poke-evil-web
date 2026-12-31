import { createContext, useContext } from 'react';
import type { PokemonCard } from '../domain/cards';
import { PokemonCardClassic } from './PokemonCardClassic';
import { PokemonCardView } from './PokemonCardView';

/** Dos diagramaciones de la misma información. */
export type CardDesign = 'nuevo' | 'inicial';

/** Diseño con el que se dibujan todas las cartas. */
export const CardDesignContext = createContext<CardDesign>('nuevo');

export function Card({ card }: { card: PokemonCard }) {
  return useContext(CardDesignContext) === 'inicial' ? <PokemonCardClassic card={card} /> : <PokemonCardView card={card} />;
}
