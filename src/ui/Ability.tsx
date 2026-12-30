import { useState } from 'react';
import type { AbilityState } from '../domain/players';

const LABELS: Record<AbilityState, string> = {
  permanent: 'Habilidad permanente',
  ready: 'Habilidad sin usar: clic para usarla',
  used: 'Habilidad ya usada',
};

/** Estado de la habilidad de personaje. La de un solo uso se apaga al usarla y no vuelve a encenderse. */
export function Ability({ initial }: { initial: AbilityState }) {
  const [state, setState] = useState(initial);

  return (
    <button
      type="button"
      className={`ability ${state}`}
      title={LABELS[state]}
      aria-label={LABELS[state]}
      disabled={state !== 'ready'}
      onClick={() => setState('used')}
    >
      {state === 'permanent' ? <span className="infinity">∞</span> : <span className="light" />}
    </button>
  );
}
