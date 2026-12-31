import { useState } from 'react';
import type { PlayerId } from '../domain/players';
import { usePlayer } from './players';

/** Los retratos viven en `public/avatars/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_AVATARS = import.meta.env.DEV;

/** Retrato redondo del jugador. Sin imagen disponible muestra su número. */
export function Avatar({ id, name }: { id: PlayerId; name: string }) {
  const [missing, setMissing] = useState(false);
  const { character } = usePlayer(id);

  return (
    <span className="avatar" role="img" aria-label={`Avatar de ${name}`}>
      {LOCAL_AVATARS && !missing ? (
        <img src={`${import.meta.env.BASE_URL}avatars/${character}.png`} alt="" onError={() => setMissing(true)} />
      ) : (
        id.slice(1)
      )}
    </span>
  );
}
