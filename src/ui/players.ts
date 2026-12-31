import { createContext, useContext } from 'react';
import { QUICK_MATCH } from '../domain/match';
import { NEUTRAL_COLOR, type Owner, type Player, type PlayerId } from '../domain/players';

/** Los jugadores de la partida en curso. */
export const PlayersContext = createContext<readonly Player[]>(QUICK_MATCH.players);

export const usePlayers = () => useContext(PlayersContext);

export const usePlayer = (id: PlayerId) => usePlayers().find((player) => player.id === id)!;

export function useOwnerColor() {
  const players = usePlayers();
  return (owner: Owner) => players.find((player) => player.id === owner)?.color ?? NEUTRAL_COLOR;
}
