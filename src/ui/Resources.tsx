import { useState, type CSSProperties } from 'react';
import { perDeck, type Deck, type PokemonCard } from '../domain/cards';
import { DECK_COLOR, icon } from './cardParts';

/** Los iconos viven en `public/balls/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_BALLS = import.meta.env.DEV;

const KINDS = [
  { id: 'pokeball', name: 'Pokeball', color: '#f08c34' },
  { id: 'superball', name: 'Superball', color: '#3a82c4' },
  { id: 'ultraball', name: 'Ultraball', color: '#ffd23c' },
] as const;

export type ResourceCounts = Record<(typeof KINDS)[number]['id'], number>;

/** Sin imagen disponible el recurso es un punto del color correspondiente. */
function Icon({ id, name, color }: (typeof KINDS)[number]) {
  const [missing, setMissing] = useState(false);

  if (!LOCAL_BALLS || missing) {
    return <span className="dot" style={{ '--dot-color': color } as CSSProperties} role="img" aria-label={name} />;
  }
  return <img src={`${import.meta.env.BASE_URL}balls/${id}.png`} alt={name} onError={() => setMissing(true)} />;
}

export function BallIcon({ id }: { id: keyof ResourceCounts }) {
  return <Icon {...KINDS.find((kind) => kind.id === id)!} />;
}

/** La ball de un mazo, la misma de las cartas; sin imagen, un punto de su color. */
function DeckBall({ deck }: { deck: Deck }) {
  const [missing, setMissing] = useState(false);

  if (!LOCAL_BALLS || missing) {
    return <span className="dot" style={{ '--dot-color': DECK_COLOR[deck] } as CSSProperties} role="img" aria-label={deck} />;
  }
  return <img src={`${import.meta.env.BASE_URL}${icon(`ball-${deck}`)}`} alt={deck} onError={() => setMissing(true)} />;
}

/**
 * Cuántas cartas tiene en la mano; al pasar el puntero, cuántas de cada mazo. El icono vive en
 * `public/card-icons/`, también fuera de git.
 */
function HandCount({ cards }: { cards: readonly PokemonCard[] }) {
  const [missing, setMissing] = useState(false);
  const total = cards.length;
  const counts = countByDeck(cards);
  const decks = Object.keys(counts) as Deck[];
  const starters = cards.filter((card) => !card.deck).length;

  return (
    <li className="hand-count" tabIndex={0} aria-label={`${total} cartas en la mano`}>
      {total}
      {!LOCAL_BALLS || missing ? (
        <span aria-hidden="true">🂠</span>
      ) : (
        <img src={`${import.meta.env.BASE_URL}card-icons/hand.png`} alt="" onError={() => setMissing(true)} />
      )}
      <ul aria-label="Cartas por mazo">
        {decks.map((deck) => (
          <li key={deck}>
            {counts[deck]}
            <DeckBall deck={deck} />
          </li>
        ))}
        {starters > 0 && (
          <li title="Starter">
            {starters}
            <span aria-label="starter">★</span>
          </li>
        )}
      </ul>
    </li>
  );
}

/** Cartas de cada mazo en una mano. */
export function countByDeck(hand: readonly { deck?: Deck }[]): Record<Deck, number> {
  return perDeck((deck) => hand.filter((card) => card.deck === deck).length);
}

export function Resources({ counts, cards, xp }: { counts: ResourceCounts; cards: readonly PokemonCard[]; xp: number }) {
  return (
    <ul className="resources" aria-label="Recursos">
      {KINDS.map((kind) => (
        <li key={kind.id} data-ball={kind.id}>
          {counts[kind.id]}
          <Icon {...kind} />
        </li>
      ))}
      <HandCount cards={cards} />
      <li className="xp" aria-label={`${xp} XP`}>
        {xp}
        <span aria-hidden="true">XP</span>
      </li>
    </ul>
  );
}
