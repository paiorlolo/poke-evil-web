import type { AbilityState } from '../domain/players';

const LABELS: Record<AbilityState, string> = {
  permanent: 'Habilidad permanente',
  ready: 'Habilidad sin usar',
  used: 'Habilidad ya usada',
};

/** Estado de la habilidad de personaje. Solo informa: se gasta al usarla desde el menú del escuadrón. */
export function Ability({ state }: { state: AbilityState }) {
  return (
    <span className={`ability ${state}`} role="img" title={LABELS[state]} aria-label={LABELS[state]}>
      {state === 'permanent' ? <span className="infinity">∞</span> : (
        // Dibujada como SVG: un elemento más chico dentro del borde se corre al redondear píxeles.
        <svg className="light" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="6" />
        </svg>
      )}
    </span>
  );
}
