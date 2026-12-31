import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent } from 'react';
import type { PokemonCard } from '../domain/cards';
import { Card } from './Card';

/** Carta ampliada en el centro de la pantalla y desde dónde sale. */
interface Preview {
  card: PokemonCard;
  style: CSSProperties;
}

function previewOf(card: PokemonCard, source: Element): Preview {
  const rect = source.getBoundingClientRect();
  const height = Math.min(window.innerHeight * 0.85, (window.innerWidth * 0.9 * 7) / 5, 700);
  return {
    card,
    style: {
      width: (height * 5) / 7,
      '--from-x': `${rect.x + rect.width / 2 - window.innerWidth / 2}px`,
      '--from-y': `${rect.y + rect.height / 2 - window.innerHeight / 2}px`,
      '--from-scale': rect.height / height,
    } as CSSProperties,
  };
}

/** Tiempo que hay que quedarse sobre una carta para que se amplíe. */
const DELAY = 1000;

/** Ampliación de cartas al pasar el mouse o enfocarlas: `triggers` va en la carta chica. */
export function useCardPreview() {
  const [preview, setPreview] = useState<Preview | null>(null);
  const timer = useRef(0);
  const hide = () => {
    window.clearTimeout(timer.current);
    setPreview(null);
  };
  const show = (card: PokemonCard, source: Element) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPreview(previewOf(card, source)), DELAY);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const triggers = (card: PokemonCard) => ({
    tabIndex: 0,
    onPointerEnter: (e: PointerEvent) => show(card, e.currentTarget),
    onPointerLeave: hide,
    onFocus: (e: FocusEvent) => show(card, e.currentTarget),
    onBlur: hide,
  });

  const overlay = preview && (
    <div className="card-preview" aria-hidden="true">
      <div key={preview.card.name} style={preview.style}>
        <Card card={preview.card} />
      </div>
    </div>
  );

  return { triggers, overlay, hide };
}
