import { useState, type Dispatch, type KeyboardEvent } from 'react';
import type { Size } from '../domain/cards';
import type { PlayerId } from '../domain/players';
import { isInPlay, squadsFor, type Squad } from '../domain/squads';
import { icon } from './cardParts';
import { describe, type SquadStatuses } from './squadStatus';
import { BallIcon } from './Resources';
import type { Balls } from '../domain/summon';
import { COST_BALLS } from '../domain/cards';

/** Los iconos viven en `public/card-icons/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_ICONS = import.meta.env.DEV;
/** Iconos que entran bajo un escuadrón; con más, el último lugar dice cuántos faltan. */
const SLOTS = 4;

export type SquadBalls = Partial<Record<Squad, Balls>>;

/** Las figuras de cada escuadrón, entrenadores incluidos. */
export type SquadMembers = Partial<Record<Squad, readonly { name: string; size: Size }[]>>;

const SIZE_NAME: Record<Size, string> = { infimo: 'ínfimo', chico: 'chico', mediano: 'mediano', grande: 'grande' };

/** La misma silueta de tamaño que usan las cartas. Sin ella, la inicial del tamaño. */
function SizeIcon({ size, name }: { size: Size; name: string }) {
  const [missing, setMissing] = useState(false);
  const label = `${name} (${SIZE_NAME[size]})`;

  return (
    <li className={`size-${size}`} title={label} aria-label={label}>
      {LOCAL_ICONS && !missing ? (
        <img src={`${import.meta.env.BASE_URL}${icon(`size-${size}`)}`} alt="" onError={() => setMissing(true)} />
      ) : (
        SIZE_NAME[size].charAt(0).toUpperCase()
      )}
    </li>
  );
}

/**
 * Una viñeta por escuadrón: con el color del jugador si está en juego, gris si no. Con Pokémon, se estira
 * hacia abajo y muestra sus tamaños; la fila reserva siempre ese alto, así el panel no cambia de tamaño.
 */
export function Squads({
  player,
  inPlay,
  members,
  balls,
  extra = false,
  status,
  highlighted,
  onHover,
  onOpen,
}: {
  player: PlayerId;
  inPlay: readonly Squad[];
  members: SquadMembers;
  balls: SquadBalls;
  extra?: boolean;
  /** Solo en el turno de este jugador: qué le queda a cada escuadrón. */
  status?: SquadStatuses;
  /** Escuadrón de este jugador sobre el que está el puntero, acá o en el mapa. */
  highlighted?: Squad;
  /** El puntero entró a la pestaña de un escuadrón en el mapa, o salió (`null`). */
  onHover: Dispatch<Squad | null>;
  onOpen: Dispatch<Squad>;
}) {
  const squads = squadsFor(extra);

  return (
    <ul className="squads" aria-label="Escuadrones" style={{ gridTemplateColumns: `repeat(${squads.length}, 1fr)` }}>
      {squads.map((squad) => {
        const active = isInPlay(squad, inPlay);
        const own = members[squad] ?? [];
        const shown = own.length > SLOTS ? own.slice(0, SLOTS - 1) : own;
        const turn = own.length > 0 ? status?.[squad] : undefined;
        // Solo las balls que tiene: sin ninguna, no se muestra nada.
        const carried = own.length > 0 ? COST_BALLS.filter((ball) => balls[squad]?.[ball]) : [];
        const label = [
          `Escuadrón ${squad}: ${active ? 'en juego' : 'fuera de juego'}`,
          ...(turn ? [describe(turn)] : []),
          ...carried.map((ball) => `${balls[squad]![ball]} ${ball}`),
        ].join(', ');
        // Solo los que tienen integrantes están en el mapa y tienen detalle.
        const enter = () => onHover(squad);
        const leave = () => onHover(null);
        const open = () => onOpen(squad);
        const interactive = own.length > 0 && {
          role: 'button',
          tabIndex: 0,
          onPointerEnter: enter,
          onPointerLeave: leave,
          onFocus: enter,
          onBlur: leave,
          onClick: open,
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            open();
          },
        };
        return (
          <li
            key={squad}
            data-squad={`${player}-${squad}`}
            className={`squad${active ? ' active' : ''}${own.length ? ' filled' : ''}${highlighted === squad ? ' highlighted' : ''}${turn?.moved && turn.acted ? ' done' : ''}`}
            title={label}
            aria-label={label}
            {...interactive}
          >
            {/* Con integrantes el renglón se reserva siempre, así las viñetas no cambian de alto con el turno. */}
            {own.length > 0 && (
              <div className="turn-pips" aria-hidden="true">
                {turn && (
                  <>
                    <i className={turn.moved || turn.blocked ? 'pip used' : 'pip'}>M</i>
                    <i className={turn.acted ? 'pip used' : 'pip'}>A</i>
                  </>
                )}
              </div>
            )}
            <span>{squad}</span>
            {own.length > 0 && (
              <ul className="sizes">
                {shown.map((member, i) => (
                  <SizeIcon key={i} size={member.size} name={member.name} />
                ))}
                {own.length > shown.length && <li className="more">+{own.length - shown.length}</li>}
              </ul>
            )}
            {carried.length > 0 && (
              <ul className="squad-balls">
                {carried.map((ball) => (
                  <li key={ball} data-ball={ball}>
                    {balls[squad]![ball]}
                    <BallIcon id={ball} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
