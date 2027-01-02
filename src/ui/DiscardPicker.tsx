import { useState } from 'react';
import { perDeck, type Deck, type PokemonCard } from '../domain/cards';
import { Card } from './Card';

/** Elegir cartas de cualquier pila de descartes (evento de excavación). */
export function DiscardPicker({
  discards,
  onTake,
}: {
  discards: Record<Deck, readonly PokemonCard[]>;
  onTake: (picked: readonly { deck: Deck; index: number }[]) => void;
}) {
  const all = Object.values(perDeck((deck) => discards[deck].map((card, index) => ({ deck, index, card })))).flat();
  const [picked, setPicked] = useState<readonly string[]>([]);
  const wanted = Math.min(2, all.length);
  const id = (entry: { deck: Deck; index: number }) => `${entry.deck}-${entry.index}`;
  const toggle = (value: string) =>
    setPicked((now) => (now.includes(value) ? now.filter((other) => other !== value) : [...now, value].slice(-wanted)));

  return (
    <div className="drawn" role="dialog" aria-label="Elegir del descarte">
      <h2>{wanted ? `Elegí ${wanted} del descarte` : 'No hay cartas descartadas'}</h2>
      <div className="discard-pick">
        {all.map((entry) => (
          <button key={id(entry)} type="button" aria-pressed={picked.includes(id(entry))} onClick={() => toggle(id(entry))}>
            <Card card={entry.card} />
          </button>
        ))}
      </div>
      <button type="button" disabled={picked.length < wanted} onClick={() => onTake(all.filter((entry) => picked.includes(id(entry))))}>
        Tomar
      </button>
    </div>
  );
}
