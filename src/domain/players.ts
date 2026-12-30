export const MAX_PLAYERS = 4;

export type PlayerId = 'p1' | 'p2' | 'p3' | 'p4';
/** Dueño de una criatura; las neutrales no son de nadie. */
export type Owner = PlayerId | 'neutral';

/** `permanent`: pasiva siempre activa. `ready` y `used`: de un solo uso por partida. */
export type AbilityState = 'permanent' | 'ready' | 'used';

export interface Player {
  id: PlayerId;
  name: string;
  color: string;
  /** Estado de muestra, hasta definir la habilidad de cada personaje. */
  ability: AbilityState;
}

/** Jugadores de la partida de muestra (hasta `MAX_PLAYERS`). */
export const PLAYERS: readonly Player[] = [
  { id: 'p1', name: 'Jugador 1', color: '#ff3b3b', ability: 'permanent' },
  { id: 'p2', name: 'Jugador 2', color: '#ffd21f', ability: 'ready' },
  { id: 'p3', name: 'Jugador 3', color: '#2f7bff', ability: 'used' },
  { id: 'p4', name: 'Jugador 4', color: '#2fd15a', ability: 'ready' },
];

export const NEUTRAL_COLOR = '#ffffff';

/** Reparte `count` criaturas: una de cada cinco queda neutral y el resto se divide en partes parejas. */
export function assignOwners(count: number, random: () => number = Math.random): Owner[] {
  const neutrals = Math.floor(count / 5);
  const owners: Owner[] = Array.from({ length: count }, (_, i) =>
    i < neutrals ? 'neutral' : PLAYERS[(i - neutrals) % PLAYERS.length]!.id,
  );
  // Fisher-Yates
  for (let i = owners.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [owners[i], owners[j]] = [owners[j]!, owners[i]!];
  }
  return owners;
}
