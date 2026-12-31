import type { CSSProperties, Dispatch } from 'react';
import type { PlayerId } from '../domain/players';
import { usePlayers } from './players';
import { Ability } from './Ability';
import { Avatar } from './Avatar';
import { Resources, type ResourceCounts } from './Resources';
import type { PokemonCard } from '../domain/cards';
import { Squads, type SquadMembers } from './Squads';
import type { Squad, SquadRef } from '../domain/squads';

/** Columna a la derecha con un bloque por jugador. */
export function PlayersPanel({
  resources,
  squads,
  members,
  highlighted,
  onHover,
  onOpen,
  hands,
  turn,
  xp,
  spent,
}: {
  resources: Record<PlayerId, ResourceCounts>;
  squads: Record<PlayerId, readonly Squad[]>;
  /** Figuras de cada escuadrón, por jugador. */
  members: Partial<Record<PlayerId, SquadMembers>>;
  /** La mano de cada jugador. */
  hands: Record<PlayerId, readonly PokemonCard[]>;
  /** A quién le toca. */
  turn: PlayerId;
  xp: Record<PlayerId, number>;
  /** Jugadores que ya usaron su habilidad de una vez por partida. */
  spent: ReadonlySet<PlayerId>;
  highlighted: SquadRef | null;
  onHover: Dispatch<SquadRef | null>;
  onOpen: Dispatch<SquadRef>;
}) {
  const players = usePlayers();
  return (
    <header className="players" aria-label="Jugadores">
      {players.map((player) => (
        <section
          key={player.id}
          className={player.id === turn ? 'player current' : 'player'}
          aria-current={player.id === turn || undefined}
          data-player={player.id}
          style={{ '--player-color': player.color } as CSSProperties}
        >
          <div className="player-head">
            <h2>{player.name}</h2>
            <div className="player-badges">
              <Ability state={spent.has(player.id) ? 'used' : player.ability} />
              <Avatar id={player.id} name={player.name} />
            </div>
          </div>
          <Resources counts={resources[player.id]} cards={hands[player.id]} xp={xp[player.id]} />
          <Squads player={player.id} inPlay={squads[player.id]} members={members[player.id] ?? {}} extra={player.extraSquad}
            highlighted={highlighted?.owner === player.id ? highlighted.squad : undefined}
            onHover={(squad) => onHover(squad && { owner: player.id, squad })}
            onOpen={(squad) => onOpen({ owner: player.id, squad })}
          />
        </section>
      ))}
    </header>
  );
}
