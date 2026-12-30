import { useState, type CSSProperties } from 'react';

/** Los dorsos viven en `public/cards/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_CARDS = import.meta.env.DEV;

/** En el orden en que se muestran, de arriba hacia abajo. */
const DECKS = [
  { id: 'pokeball', name: 'Mazo Pokeball', color: '#e30613' },
  { id: 'superball', name: 'Mazo Superball', color: '#1a75bb' },
  { id: 'ultraball', name: 'Mazo Ultraball', color: '#ef9008' },
  { id: 'masterball', name: 'Mazo Masterball', color: '#853391' },
];

/** Mazo boca abajo y acostado. Sin imagen disponible el dorso es de un color liso. */
function Deck({ id, name, color }: (typeof DECKS)[number]) {
  const [missing, setMissing] = useState(false);

  return (
    <li className="deck" style={{ '--deck-color': color } as CSSProperties} aria-label={name}>
      <div className="card">
        {LOCAL_CARDS && !missing && (
          <img src={`${import.meta.env.BASE_URL}cards/${id}.png`} alt="" onError={() => setMissing(true)} />
        )}
      </div>
    </li>
  );
}

export function Decks() {
  return (
    <ul className="decks" aria-label="Mazos">
      {DECKS.map((deck) => (
        <Deck key={deck.id} {...deck} />
      ))}
    </ul>
  );
}
