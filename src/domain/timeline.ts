/** La línea de tiempo es más corta con cuatro jugadores. */
export const timelineSteps = (players: number) => (players >= 4 ? 15 : 17);

/** El marcador avanza un paso y se queda en el último: qué pasa ahí está por definir. */
export const advance = (step: number, players: number) => Math.min(step + 1, timelineSteps(players));
