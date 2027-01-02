import { useEffect, useRef } from 'react';
import type { TrainerId } from '../domain/characters';
import { COST_BALLS, type PokemonCard } from '../domain/cards';
import { trainersOf, unitsOf, type PlacedSquad } from '../domain/summon';
import { Card } from './Card';
import { fitCards } from './fitCards';
import { usePlayers } from './players';
import { GUARDIAN_COLOR, NEUTRAL_COLOR, type PlayerColor } from '../domain/players';
import { eggCard } from '../domain/egg';
import { TrainerCard } from './TrainerCard';
import { SquadSummary } from './SquadSummary';
import { BallIcon } from './Resources';
import { useSize } from './useSize';

const GAP = 10;

/** Las cartas de los integrantes, tan grandes como permita el lugar sin scroll. */
function Members({ members, trainers }: { members: readonly PokemonCard[]; trainers: readonly TrainerId[] }) {
  const area = useRef<HTMLUListElement>(null);
  const { width, height } = useSize(area);
  // Con 2px de holgura: las medidas del DOM vienen redondeadas y la última carta saltaría de fila.
  const cardWidth = fitCards(members.length + trainers.length, width - 2, height - 2, GAP);

  return (
    <ul ref={area} aria-label="Integrantes" style={{ gap: GAP }}>
      {trainers.map((trainer) => (
        <li key={trainer} style={{ width: cardWidth }}>
          <TrainerCard id={trainer} />
        </li>
      ))}
      {members.map((member, i) => (
        <li key={i} style={{ width: cardWidth }}>
          <Card card={member} />
        </li>
      ))}
    </ul>
  );
}

/** Ventana con el escuadrón combinado y las cartas que lo componen. Se cierra con Esc o con un clic afuera. */
export function SquadDetail({
  inspected,
  egg,
  onClose,
}: {
  inspected: PlacedSquad;
  /** El escuadrón está sobre su huevo: el color de su dueño. */
  egg?: PlayerColor;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onPress = (e: PointerEvent) => !(e.target as Element).closest('.squad-box') && onClose();
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
    };
  }, [onClose]);

  const { owner, squad } = inspected;
  // El huevo no es un integrante: solo se combina mientras el escuadrón está encima.
  const members = egg ? [...inspected.members, eggCard(egg)] : inspected.members;
  const player = usePlayers().find((other) => other.id === owner);
  const color = player?.color ?? (inspected.members.some((member) => member.guardian) ? GUARDIAN_COLOR : NEUTRAL_COLOR);
  // Un neutral no es un escuadrón de nadie: se presenta con su nombre.
  const title = player ? `${player.name} - Escuadrón ${squad}` : `${members[0]!.name} · neutral`;
  const units = unitsOf({ ...inspected, members });

  return (
    <div className="squad-detail">
      <div
        className="squad-box wide"
        role="dialog"
        aria-label={title}
        style={{ borderColor: color }}
      >
        <header>
          <h2 style={{ color: color }}>{title}</h2>
          {/* Un neutral no junta recursos. */}
          {player && (
            <ul className="squad-resources" aria-label="Recursos del escuadrón">
              {COST_BALLS.map((ball) => (
                <li key={ball}>
                  <BallIcon id={ball} />
                  {inspected.balls?.[ball] ?? 0}
                </li>
              ))}
              {inspected.items?.map((item, i) => (
                <li key={i}>{item.name}</li>
              ))}
            </ul>
          )}
          <button type="button" onClick={onClose} autoFocus>
            Cerrar
          </button>
        </header>
        <div className="squad-content">
          {/* También con un solo integrante, sea de un jugador o neutral. */}
          <SquadSummary members={units} />
          <Members members={members} trainers={trainersOf(inspected)} />
        </div>
      </div>
    </div>
  );
}
