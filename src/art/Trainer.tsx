import { useState } from 'react';
import { PLAYERS, type PlayerId } from '../domain/players';
import { ownerColor } from './Outlines';

/** Las figuras viven en `public/trainers/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_TRAINERS = import.meta.env.DEV;
/** Caja de la figura: la altura de un hexágono, sobresaliendo apenas por arriba. */
const SIDE = 42;
const FEET = 18;

/** Personaje de un jugador. Sin imagen disponible se dibuja un peón de su color. */
export function Trainer({ x, y, player }: { x: number; y: number; player: PlayerId }) {
  const [missing, setMissing] = useState(false);
  const label = `Personaje del ${PLAYERS.find((p) => p.id === player)!.name}`;

  if (!LOCAL_TRAINERS || missing) {
    return (
      <g className="pawn" role="img" aria-label={label} fill={ownerColor(player)}>
        <path d={`M ${x - 9} ${y + 10} L ${x} ${y - 6} L ${x + 9} ${y + 10} Z`} />
        <circle cx={x} cy={y - 7} r={5} />
      </g>
    );
  }
  return (
    <image
      className="trainer"
      role="img"
      aria-label={label}
      href={`${import.meta.env.BASE_URL}trainers/${player}.png`}
      x={x - SIDE / 2}
      y={y + FEET - SIDE}
      width={SIDE}
      height={SIDE}
      preserveAspectRatio="xMidYMax meet"
      filter={`url(#outline-${player})`}
      onError={() => setMissing(true)}
    />
  );
}
