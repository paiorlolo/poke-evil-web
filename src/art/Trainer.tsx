import { useState } from 'react';
import { trainerUnit, type TrainerId } from '../domain/characters';
import type { PlayerId } from '../domain/players';
import { usePlayer } from '../ui/players';
import { outlineId } from './Outlines';

/** Las figuras viven en `public/trainers/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_TRAINERS = import.meta.env.DEV;
/** Caja de la figura: la altura de un hexágono, sobresaliendo apenas por arriba. */
const SIDE = 42;
const FEET = 18;

/** James y Jessie juntos se ven como una sola figura. */
export type FigureId = TrainerId | 'team-rocket';

/** Qué figura representa a los entrenadores de un escuadrón; `undefined` si no tiene. */
export function figureOf(trainers: readonly TrainerId[]): FigureId | undefined {
  return trainers.includes('james') && trainers.includes('jessie') ? 'team-rocket' : trainers[0];
}

/** Entrenador en el mapa. Sin imagen disponible se dibuja un peón del color de su jugador. */
export function Trainer({
  x,
  y,
  player,
  id,
  done,
  plain,
}: {
  x: number;
  y: number;
  player: PlayerId;
  id: FigureId;
  done?: boolean;
  /** Sin el contorno del jugador. */
  plain?: boolean;
}) {
  const [missing, setMissing] = useState(false);
  const { name, character, color } = usePlayer(player);
  const label =
    id === character
      ? `Personaje del ${name}`
      : `${id === 'team-rocket' ? 'Equipo Rocket' : trainerUnit(id).name} (${name})`;

  if (!LOCAL_TRAINERS || missing) {
    return (
      <g className="pawn" role="img" aria-label={label} fill={done ? '#8a847e' : color} stroke={done ? color : undefined}>
        <path d={`M ${x - 9} ${y + 10} L ${x} ${y - 6} L ${x + 9} ${y + 10} Z`} />
        <circle cx={x} cy={y - 7} r={5} />
      </g>
    );
  }
  return (
    <image
      className={plain && done ? 'trainer spent' : 'trainer'}
      role="img"
      aria-label={label}
      href={`${import.meta.env.BASE_URL}trainers/${id}.png`}
      x={x - SIDE / 2}
      y={y + FEET - SIDE}
      width={SIDE}
      height={SIDE}
      preserveAspectRatio="xMidYMax meet"
      filter={plain ? undefined : `url(#${outlineId(player, done)})`}
      onError={() => setMissing(true)}
    />
  );
}
