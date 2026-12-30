import type { CSSProperties } from 'react';
import { PLAYERS } from '../domain/players';
import { Ability } from './Ability';
import { Avatar } from './Avatar';
import { Resources, type ResourceCounts } from './Resources';

/** Valores de muestra hasta que existan las reglas de recursos. */
const SAMPLE_COUNTS: ResourceCounts = { pokeball: 1, superball: 2, ultraball: 1 };

/** Franja superior con un bloque por jugador. */
export function PlayersPanel() {
  return (
    <header className="players" aria-label="Jugadores">
      {PLAYERS.map((player) => (
        <section
          key={player.id}
          className="player"
          style={{ '--player-color': player.color } as CSSProperties}
        >
          <div className="player-head">
            <h2>{player.name}</h2>
            <div className="player-badges">
              <Ability initial={player.ability} />
              <Avatar id={player.id} name={player.name} />
            </div>
          </div>
          {/* Escuadrones: espacio reservado, se define más adelante. */}
          <Resources counts={SAMPLE_COUNTS} />
          <div className="slot">Escuadrones</div>
        </section>
      ))}
    </header>
  );
}
