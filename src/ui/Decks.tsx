import { useState, type CSSProperties, type Dispatch, type KeyboardEvent } from 'react';
import type { Deck as DeckId, PokemonCard } from '../domain/cards';
import { tradeOptions, type TradeOffer } from '../domain/trade';
import { BallIcon } from './Resources';
import { useCardPreview } from './CardPreview';
import { Card } from './Card';

/** Los dorsos viven en `public/cards/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_CARDS = import.meta.env.DEV;

/** En el orden en que se muestran, de arriba hacia abajo. */
const DECKS: readonly { id: DeckId; name: string; color: string }[] = [
  { id: 'pokeball', name: 'Mazo Pokeball', color: '#e30613' },
  { id: 'superball', name: 'Mazo Superball', color: '#1a75bb' },
  { id: 'ultraball', name: 'Mazo Ultraball', color: '#ef9008' },
  { id: 'masterball', name: 'Mazo Masterball', color: '#853391' },
];

/** Hace que un `div` se comporte como botón: clic izquierdo, Enter o espacio. */
const button = (onPress: () => void) => ({
  role: 'button',
  tabIndex: 0,
  onClick: onPress,
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onPress();
  },
});

/** Mazo boca abajo y acostado. Sin imagen disponible el dorso es de un color liso. */
function Deck({ id, name, color, count, onDraw }: (typeof DECKS)[number] & { count: number; onDraw: () => void }) {
  const [missing, setMissing] = useState(false);
  const label = `${name}: ${count} cartas`;

  return (
    <div
      className={count ? 'deck' : 'deck empty'}
      style={{ '--deck-color': color } as CSSProperties}
      aria-label={label}
      title={label}
      {...button(onDraw)}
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

/** Cada mazo con su descarte debajo: se ve la última carta descartada. Un clic en cualquiera roba su carta. */
export function Decks({
  decks,
  discards,
  offered,
  onDraw,
  onRecover,
}: {
  decks: Record<DeckId, readonly PokemonCard[]>;
  discards: Record<DeckId, readonly PokemonCard[]>;
  offered: TradeOffer | null;
  onDraw: Dispatch<DeckId>;
  onRecover: Dispatch<DeckId>;
}) {
  const { triggers, overlay, hide } = useCardPreview();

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
                  {...button(() => {
                    hide();
                    onRecover(deck.id);
                  })}
                >
                  <Card card={discard} />
                </div>
              )}
              <Deck {...deck} count={decks[deck.id].length} onDraw={() => onDraw(deck.id)} />
            </li>
          );
        })}
      </ul>
      <TradeZone offered={offered} />
      {overlay}
    </>
  );
}
