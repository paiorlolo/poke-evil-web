import { useState } from 'react';
import type { Owner } from '../domain/players';
import { useOwnerColor } from '../ui/players';

/** Los sprites viven en `public/sprites/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_SPRITES = import.meta.env.DEV;
/** Lado del lienzo de `sprites/dex`, escalado para conservar la proporción entre criaturas. */
const SPRITE_SIDE = 202 * 0.5;

/** Criatura sobre un hexágono. Sin sprite disponible se dibuja una ficha genérica. */
export function Token({ x, y, dex, owner }: { x: number; y: number; dex: number; owner: Owner }) {
  const [missing, setMissing] = useState(false);
  const ownerColor = useOwnerColor();

  if (!LOCAL_SPRITES || missing) {
    return <circle className="token" cx={x} cy={y} r={9} stroke={ownerColor(owner)} />;
  }
  return (
    <image
      className="sprite"
      filter={`url(#outline-${owner})`}
      href={`${import.meta.env.BASE_URL}sprites/dex/${String(dex).padStart(3, '0')}.png`}
      x={x - SPRITE_SIDE / 2}
      y={y - SPRITE_SIDE / 2}
      width={SPRITE_SIDE}
      height={SPRITE_SIDE}
      onError={() => setMissing(true)}
    />
  );
}
