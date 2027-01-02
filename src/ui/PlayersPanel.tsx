import type { CSSProperties, Dispatch } from 'react';
import type { PlayerId } from '../domain/players';
import { usePlayers } from './players';
import { Ability } from './Ability';
import { Avatar } from './Avatar';
import { Resources } from './Resources';
import type { PokemonCard } from '../domain/cards';
import { Squads, type SquadBalls, type SquadMembers } from './Squads';
import type { SquadStatuses } from './squadStatus';
import type { Squad, SquadRef } from '../domain/squads';

/** Columna a la derecha con un bloque por jugador. */
export function PlayersPanel({
  balls,
  squads,
  members,
  status,
  highlighted,
  onHover,
  onOpen,
  onFocusTrainer,
  hands,
  turn,
  xp,
  spent,
  eliminated,
}: {
  /** Recursos de cada escuadrón, por jugador. */
  balls: Partial<Record<PlayerId, SquadBalls>>;
  squads: Record<PlayerId, readonly Squad[]>;
  /** Figuras de cada escuadrón, por jugador. */
  members: Partial<Record<PlayerId, SquadMembers>>;
  /** Qué le queda por hacer a cada escuadrón del jugador en turno. */
  status: SquadStatuses;
  /** La mano de cada jugador. */
  hands: Record<PlayerId, readonly PokemonCard[]>;
  /** A quién le toca. */
  turn: PlayerId;
  xp: Record<PlayerId, number>;
  /** Jugadores que ya usaron su habilidad de una vez por partida. */
  spent: ReadonlySet<PlayerId>;
  /** Jugadores que ya perdieron la partida. */
  eliminated: ReadonlySet<PlayerId>;
  highlighted: SquadRef | null;
  onHover: Dispatch<SquadRef | null>;
  onOpen: Dispatch<SquadRef>;
  /** Clic en el avatar: llevar el mapa al escuadrón E de ese jugador. */
  onFocusTrainer: Dispatch<PlayerId>;
}) {
  const players = usePlayers();
  return (
    <header className="players" aria-label="Jugadores">
      {players.map((player) => (
        <section
          key={player.id}
          className={eliminated.has(player.id) ? 'player out' : player.id === turn ? 'player current' : 'player'}
          aria-current={player.id === turn || undefined}
          data-player={player.id}
          style={{ '--player-color': player.color } as CSSProperties}
        >
          {eliminated.has(player.id) && <p className="out-tag">Eliminado</p>}
          <div className="player-head">
            <h2>
              {player.name}
            </h2>
            <div className="player-badges">
              <Resources cards={hands[player.id]} xp={xp[player.id]} />
              <Ability state={spent.has(player.id) ? 'used' : player.ability} />
              <button
                type="button"
                className="avatar-button"
                aria-label={`Ver el escuadrón E de ${player.name} en el mapa`}
                title={`Ver el escuadrón E de ${player.name}`}
                onClick={() => onFocusTrainer(player.id)}
              >
                <Avatar id={player.id} name={player.name} />
              </button>
            </div>
          </div>
          <Squads player={player.id} inPlay={squads[player.id]} members={members[player.id] ?? {}} balls={balls[player.id] ?? {}} extra={player.extraSquad}
            status={player.id === turn ? status : undefined}
            highlighted={highlighted?.owner === player.id ? highlighted.squad : undefined}
            onHover={(squad) => onHover(squad && { owner: player.id, squad })}
            onOpen={(squad) => onOpen({ owner: player.id, squad })}
          />
        </section>
      ))}
    </header>
  );
}
