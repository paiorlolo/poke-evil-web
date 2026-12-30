import { useState, type CSSProperties } from 'react';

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

export function Resources({ counts }: { counts: ResourceCounts }) {
  return (
    <ul className="resources" aria-label="Recursos">
      {KINDS.map((kind) => (
        <li key={kind.id}>
          {counts[kind.id]}
          <Icon {...kind} />
        </li>
      ))}
    </ul>
  );
}
