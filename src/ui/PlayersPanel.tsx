import type { CSSProperties } from 'react';
import { PLAYERS } from '../domain/players';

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
          <h2>{player.name}</h2>
          {/* Espacios reservados: el contenido se define más adelante. */}
          <div className="slot">Recursos</div>
          <div className="slot">Escuadrones</div>
        </section>
      ))}
    </header>
  );
}
