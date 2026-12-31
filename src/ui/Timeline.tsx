import { useState } from 'react';

/** El icono vive en `public/card-icons/`, fuera de git: solo se pide en desarrollo. */
const LOCAL_ICONS = import.meta.env.DEV;

/** El último paso de la línea: el icono de Dynamax o, sin imagen, su número. */
function LastStep({ step }: { step: number }) {
  const [missing, setMissing] = useState(false);

  if (!LOCAL_ICONS || missing) return step;
  return (
    <img src={`${import.meta.env.BASE_URL}card-icons/dynamax.png`} alt="Dynamax" onError={() => setMissing(true)} />
  );
}

/** Línea de tiempo de la partida; `current` es el paso donde está el marcador, desde 1. */
export function Timeline({ steps, current }: { steps: number; current: number }) {
  return (
    <ol className="timeline" aria-label={`Línea de tiempo: paso ${current} de ${steps}`}>
      {Array.from({ length: steps }, (_, i) => i + 1).map((step) => (
        <li
          key={step}
          className={[step < current ? 'past' : step === current ? 'now' : '', step === steps && 'last']
            .filter(Boolean)
            .join(' ')}
          aria-current={step === current ? 'step' : undefined}
        >
          {step === steps ? <LastStep step={step} /> : step}
        </li>
      ))}
    </ol>
  );
}
