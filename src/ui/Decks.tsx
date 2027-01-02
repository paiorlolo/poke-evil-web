import { useState, type CSSProperties, type Dispatch } from 'react';
import type { Deck as DeckId, PokemonCard } from '../domain/cards';
import { tradeOptions, type TradeOffer } from '../domain/trade';
import { BallIcon } from './Resources';
import { useCardPreview } from './CardPreview';
import { Card } from './Card';
import { DECK_COLORS } from './deckColors';
import type { DeckCard } from '../domain/events';

/** Los dorsos viven en `public/cards/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_CARDS = import.meta.env.DEV;

/** En el orden en que se muestran, de arriba hacia abajo. */
const DECKS: readonly { id: DeckId; name: string; color: string }[] = [
  { id: 'pokeball', name: 'Mazo Pokeball', color: DECK_COLORS.pokeball },
  { id: 'superball', name: 'Mazo Superball', color: DECK_COLORS.superball },
  { id: 'ultraball', name: 'Mazo Ultraball', color: DECK_COLORS.ultraball },
  { id: 'masterball', name: 'Mazo Masterball', color: DECK_COLORS.masterball },
];

/** Mazo boca abajo y acostado. Sin imagen disponible el dorso es de un color liso. */
function Deck({
  id,
  name,
  color,
  count,
  onDraw,
}: (typeof DECKS)[number] & { count: number; onDraw?: Dispatch<DeckId> }) {
  const [missing, setMissing] = useState(false);
  const label = `${name}: ${count} cartas`;

  return (
    <div
      className={count ? 'deck' : 'deck empty'}
      style={{ '--deck-color': color } as CSSProperties}
      aria-label={label}
      title={label}
      role={onDraw && 'button'}
      tabIndex={onDraw && 0}
      onClick={onDraw && (() => onDraw(id))}
      onKeyDown={onDraw && ((e) => (e.key === 'Enter' || e.key === ' ') && onDraw(id))}
    >
      {/* El color liso es solo el reemplazo: detrás de la imagen asomaría como un filo. */}
      <div className={LOCAL_CARDS && !missing ? 'card' : 'card plain'}>
        {LOCAL_CARDS && !missing && (
          <img src={`${import.meta.env.BASE_URL}cards/${id}.png`} alt="" onError={() => setMissing(true)} />
        )}
      </div>
    </div>
  );
}

/**
 * Columna donde se suelta una carta para cambiarla por un recurso; siempre está, para poder medirla.
 * Si la carta admite varios, se parte en una sección por recurso (ver `tradeBall`).
 */
function TradeZone({ offered }: { offered: TradeOffer | null }) {
  const options = offered ? tradeOptions(offered.card) : [];

  return (
    <div className={offered ? 'trade-zone active' : 'trade-zone'} role="status">
      {options.map((ball) => (
        <div key={ball} className={options.length > 1 && ball === offered!.ball ? 'section chosen' : 'section'}>
          <p>
            {options.length > 1 ? 'Cambiar por 1' : 'Soltá para cambiar por 1'} <BallIcon id={ball} />
          </p>
        </div>
      ))}
    </div>
  );
}

/** Cada mazo con su descarte debajo: se ve la última carta descartada. Para robar se usa `DeckPicker`. */
export function Decks({
  decks,
  discards,
  offered,
  onDraw,
}: {
  decks: Record<DeckId, readonly DeckCard[]>;
  discards: Record<DeckId, readonly PokemonCard[]>;
  offered: TradeOffer | null;
  /** Solo en las partidas sin restricciones: un clic en el mazo roba. */
  onDraw?: Dispatch<DeckId>;
}) {
  const { triggers, overlay } = useCardPreview();

  return (
    <>
      <ul className={offered ? 'decks offered' : 'decks'} aria-label="Mazos">
        {DECKS.map((deck) => {
          const discard = discards[deck.id].at(-1);
          return (
            <li key={deck.id} className="pile">
              {discard && (
                <div
                  className="discard"
                  aria-label={`Descarte del ${deck.name}: ${discard.name}`}
                  {...triggers(discard)}
                >
                  <Card card={discard} />
                </div>
              )}
              <Deck {...deck} count={decks[deck.id].length} onDraw={onDraw} />
            </li>
          );
        })}
      </ul>
      <TradeZone offered={offered} />
      {overlay}
    </>
  );
}

/**
 * Popup para robar: el panel de mazos girado 90 grados a la izquierda, así quedan en fila, de pie, y con el
 * tope de cada descarte asomando debajo del mazo.
 */
export function DeckPicker({
  title,
  decks,
  discards,
  onDraw,
  onRecover,
  onCancel,
  onPeek,
}: {
  title: string;
  decks: Record<DeckId, readonly DeckCard[]>;
  discards: Record<DeckId, readonly PokemonCard[]>;
  onDraw: Dispatch<DeckId>;
  onRecover: Dispatch<DeckId>;
  /** El robo del turno es obligatorio y no se puede cancelar. */
  onCancel?: () => void;
  /** Oculta el popup para mirar la partida antes de elegir. */
  onPeek: () => void;
}) {
  const { triggers, overlay, hide } = useCardPreview();

  return (
    <div className="draw-picker" role="dialog" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {DECKS.map(({ id, name, color }) => {
          const discard = discards[id].at(-1);
          return (
            <li key={id}>
              {/* El descarte va antes: queda debajo del mazo y asoma por arriba y a la derecha. */}
              <div className="picker-pile">
                {discard && (
                  <button
                    type="button"
                    className="picker-discard"
                    aria-label={`Robar del descarte del ${name}: ${discard.name}`}
                    {...triggers(discard)}
                    onClick={() => {
                      hide();
                      onRecover(id);
                    }}
                  >
                    <Card card={discard} />
                  </button>
                )}
                <button
                  type="button"
                  className="picker-deck"
                  style={{ '--deck-color': color } as CSSProperties}
                  aria-label={`Robar del ${name}`}
                  disabled={decks[id].length === 0}
                  onClick={() => onDraw(id)}
                >
                  {LOCAL_CARDS && (
                    <img
                      src={`${import.meta.env.BASE_URL}cards/${id}.png`}
                      alt=""
                      onError={(e) => e.currentTarget.remove()}
                    />
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p>Del descarte, la carta va a tu mano y no se puede descartar por recursos.</p>
      <div className="picker-actions">
        <button type="button" onClick={onPeek}>
          Ver partida
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
      {overlay}
    </div>
  );
}
