import { characterOf, type CharacterId } from './characters';
import type { Squad } from './squads';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

/** El lugar del jugador en la mesa: define su fogata. */
export type PlayerId = 'p1' | 'p2' | 'p3' | 'p4';
/** Dueño de una criatura; las neutrales no son de nadie. */
export type Owner = PlayerId | 'neutral';

export type PlayerColor = 'rojo' | 'amarillo' | 'azul' | 'verde';

export const PLAYER_COLORS: Record<PlayerColor, string> = {
  rojo: '#ff3b3b',
  amarillo: '#ffd21f',
  azul: '#2f7bff',
  verde: '#2fd15a',
};

export const NEUTRAL_COLOR = '#ffffff';

/** `permanent`: pasiva siempre activa. `ready` y `used`: de un solo uso por partida. */
export type AbilityState = 'permanent' | 'ready' | 'used';

/** Lo que se elige de cada jugador al configurar la partida. */
export interface PlayerPick {
  character: CharacterId;
  color: PlayerColor;
}

export interface Player {
  id: PlayerId;
  name: string;
  character: CharacterId;
  colorId: PlayerColor;
  color: string;
  ability: AbilityState;
  /** Escuadrones en juego además del E al empezar la partida. */
  squads: readonly Squad[];
  /** Su personaje permite un escuadrón más. */
  extraSquad?: boolean;
}

/** De a dos se sientan en fogatas opuestas. */
const SEATS: Record<number, readonly PlayerId[]> = {
  2: ['p1', 'p3'],
  3: ['p1', 'p2', 'p3'],
  4: ['p1', 'p2', 'p3', 'p4'],
};

export function createPlayers(picks: readonly PlayerPick[]): Player[] {
  return picks.map(({ character, color }, i) => ({
    id: SEATS[picks.length]![i]!,
    name: `Jugador ${i + 1}`,
    character,
    colorId: color,
    color: PLAYER_COLORS[color],
    ability: characterOf(character).permanent ? 'permanent' : 'ready',
    squads: [],
    extraSquad: characterOf(character).extraSquad,
  }));
}
