/** Mazos y descartes: pilas cuya carta de arriba es la última. */

/** La carta de arriba y la pila que queda, o `null` si está vacía. */
export function draw<T>(pile: readonly T[]): { card: T; rest: readonly T[] } | null {
  if (pile.length === 0) return null;
  return { card: pile[pile.length - 1]!, rest: pile.slice(0, -1) };
}

export function shuffle<T>(cards: readonly T[], random: () => number = Math.random): T[] {
  const pile = [...cards];
  // Fisher-Yates
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pile[i], pile[j]] = [pile[j]!, pile[i]!];
  }
  return pile;
}
