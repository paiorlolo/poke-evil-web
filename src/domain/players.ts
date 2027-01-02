import { CHARACTERS, characterOf, type CharacterId } from './characters';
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
/** El borde de los Guardianes neutrales: el rosa de los portales de aparición. */
export const GUARDIAN_COLOR = '#ff4fb0';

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

/** Lo elegido en la configuración, donde el personaje puede dejarse al azar. */
export interface SetupPick {
  character: CharacterId | 'azar';
  color: PlayerColor;
}

/** Sortea los personajes dejados al azar entre los que nadie eligió: todos quedan distintos. */
export function drawCharacters(picks: readonly SetupPick[], random: () => number = Math.random): PlayerPick[] {
  const free = CHARACTERS.map(({ id }) => id).filter((id) => !picks.some((pick) => pick.character === id));
  return picks.map(({ character, color }) => ({
    character: character === 'azar' ? free.splice(Math.floor(random() * free.length), 1)[0]! : character,
    color,
  }));
}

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
