import { useEffect, useState } from 'react';
import { SAMPLE_HAND } from '../domain/cards';
import { Card, CardDesignContext, type CardDesign } from './Card';

const DESIGNS: readonly { id: CardDesign; name: string }[] = [
  { id: 'nuevo', name: 'Diseño nuevo' },
  { id: 'inicial', name: 'Diseño original' },
];

/** Configuración: por ahora, el diseño de las cartas, mostrando la misma carta en cada uno. */
export function Settings({
  design,
  onDesign,
  onBack,
  onLeave,
}: {
  design: CardDesign;
  onDesign: (design: CardDesign) => void;
  onBack: () => void;
  /** Deja la partida, que no se guarda, y vuelve al menú. */
  onLeave: () => void;
}) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onBack();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <div className="screen" role="dialog" aria-label="Configuración">
      <h2>Configuración</h2>
      <p>Diseño de las cartas Pokémon</p>
      <div className="designs">
        {DESIGNS.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={design === id} onClick={() => onDesign(id)}>
            <CardDesignContext.Provider value={id}>
              <Card card={SAMPLE_HAND[0]!} />
            </CardDesignContext.Provider>
            <span>{name}</span>
          </button>
        ))}
      </div>
      <button type="button" className="menu-button back" onClick={onBack} autoFocus>
        Volver
      </button>
      {leaving ? (
        <div className="leave" role="alertdialog" aria-label="Abandonar partida">
          <p>Se pierde la partida en curso.</p>
          <button type="button" className="menu-button danger" onClick={onLeave}>
            Abandonar
          </button>
          <button type="button" className="menu-button back" onClick={() => setLeaving(false)} autoFocus>
            Seguir jugando
          </button>
        </div>
      ) : (
        <button type="button" className="menu-button danger" onClick={() => setLeaving(true)}>
          Abandonar partida
        </button>
      )}
    </div>
  );
}
