import type { CSSProperties } from 'react';
import type { EventCard } from '../domain/events';
import { DECK_COLORS } from './deckColors';

/** El arte vive en `public/events/`, fuera de git: solo se pide en desarrollo. */
const LOCAL_ART = import.meta.env.DEV;

function Art({ path, className }: { path: string; className: string }) {
  if (!LOCAL_ART) return null;
  return (
    <img
      className={className}
      src={`${import.meta.env.BASE_URL}events/${path}.png`}
      alt=""
      draggable={false}
      onError={(e) => e.currentTarget.remove()}
    />
  );
}

/** El mazo de excavación no está en pantalla, pero es marrón. */
const EXCAVATION_COLOR = '#7a4a21';
const colored = (card: EventCard) =>
  ({ '--deck-color': card.deck === 'excavacion' ? EXCAVATION_COLOR : DECK_COLORS[card.deck] }) as CSSProperties;

/**
 * La carta de evento es la única apaisada. Al robarla (`entering`) sale de pie, como las demás, y gira 90 grados
 * a la derecha.
 */
export function EventCardView({
  card,
  entering,
  onEntered,
}: {
  card: EventCard;
  entering?: boolean;
  onEntered?: () => void;
}) {
  return (
    <article className={entering ? 'event-card entering' : 'event-card'} style={colored(card)} onAnimationEnd={onEntered}>
      <Art path="background" className="event-back" />
      <h3>Evento Unown</h3>
      <div className="event-art">
        <Art path={`unown/${card.unown}`} className="event-unown" />
      </div>
      <p>{card.text}</p>
    </article>
  );
}

/**
 * Eventos por resolver, en orden de llegada, entre el mapa y los jugadores. Mientras se resuelven (`solving`, la
 * posición del actual) la columna queda por encima del velo, con los ya resueltos apagados.
 */
export function EventQueue({ events, solving }: { events: readonly EventCard[]; solving: number | null }) {
  const state = (i: number) => (solving === null || i > solving ? undefined : i < solving ? 'done' : 'current');

  return (
    <section className={solving === null ? 'event-queue' : 'event-queue solving'} aria-labelledby="event-queue-title">
      <h2 id="event-queue-title">Eventos</h2>
      <ol>
        {events.map((card, i) => (
          <li
            key={card.name}
            className={state(i)}
            style={colored(card)}
            title={card.text}
            aria-current={state(i) === 'current' || undefined}
            aria-label={`Evento ${i + 1}: ${card.text}`}
          >
            <Art path={`unown/${card.unown}`} className="event-unown" />
          </li>
        ))}
      </ol>
    </section>
  );
}
