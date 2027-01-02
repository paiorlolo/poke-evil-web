import { COST_BALLS, type CostBall, type PokemonCard } from './cards';

/** Recursos por los que se puede entregar la carta: la ball de su mazo, cualquiera si es Masterball, o ninguno. */
export function tradeOptions(card: PokemonCard): readonly CostBall[] {
  if (!card.deck || card.noTrade) return [];
  return card.deck === 'masterball' ? COST_BALLS : [card.deck];
}

/**
 * Recurso que se obtiene al soltar la carta a la altura `fraction` (0 arriba, 1 abajo) de la columna de mazos,
 * que se reparte en partes iguales entre las opciones.
 */
export function tradeBall(card: PokemonCard, fraction: number): CostBall | undefined {
  const options = tradeOptions(card);
  return options[Math.min(options.length - 1, Math.max(0, Math.floor(fraction * options.length)))];
}

/**
 * La carta robada al empezar el turno se puede descartar en el acto por lo que dice su coste, pero de un solo
 * tipo de ball: estas son las opciones.
 */
export function drawOptions(card: PokemonCard): readonly { ball: CostBall; amount: number }[] {
  return COST_BALLS.flatMap((ball) => (card.cost[ball] ? [{ ball, amount: card.cost[ball] }] : []));
}

/** Carta sobre la columna de mazos y el recurso que daría si se la soltara ahí. */
export interface TradeOffer {
  card: PokemonCard;
  ball: CostBall;
}
