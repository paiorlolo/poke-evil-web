import { useState } from 'react';
import type { Owner } from '../domain/players';
import { useOwnerColor } from '../ui/players';
import { outlineId } from './Outlines';

/** Los sprites viven en `public/sprites/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_SPRITES = import.meta.env.DEV;
/** Lado del lienzo de `sprites/dex`, escalado para conservar la proporción entre criaturas. */
const SPRITE_SIDE = 202 * 0.5;

/** Criatura sobre un hexágono. Sin sprite disponible se dibuja una ficha genérica. */
export function Token({
  x,
  y,
  dex,
  owner,
  done,
  plain,
  guardian,
  art,
}: {
  x: number;
  y: number;
  dex: number;
  owner: Owner;
  done?: boolean;
  /** Sin el contorno del dueño. */
  plain?: boolean;
  guardian?: boolean;
  /** Imagen propia, en `public/`, en lugar del sprite de su número. */
  art?: string;
}) {
  const [missing, setMissing] = useState(false);
  const ownerColor = useOwnerColor();

  if (!LOCAL_SPRITES || missing) {
    return <circle className={done ? 'token done' : 'token'} cx={x} cy={y} r={9} stroke={ownerColor(owner)} />;
  }
  // La ilustración propia llena su lienzo: más chica para no tapar los vecinos.
  const side = art ? SPRITE_SIDE * 0.68 : SPRITE_SIDE;
  return (
    <image
      className={plain && done ? 'sprite spent' : 'sprite'}
      filter={plain ? undefined : `url(#${outlineId(guardian && owner === 'neutral' ? 'guardian' : owner, done)})`}
      href={`${import.meta.env.BASE_URL}${art ?? `sprites/dex/${String(dex).padStart(3, '0')}.png`}`}
      x={x - side / 2}
      y={y - side / 2}
      width={side}
      height={side}
      onError={() => setMissing(true)}
    />
  );
}
