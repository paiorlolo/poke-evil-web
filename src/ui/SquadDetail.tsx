import { useEffect, useRef } from 'react';
import type { TrainerId } from '../domain/characters';
import type { PokemonCard } from '../domain/cards';
import { trainersOf, unitsOf, type PlacedSquad } from '../domain/summon';
import { Card } from './Card';
import { fitCards } from './fitCards';
import { usePlayer } from './players';
import { TrainerCard } from './TrainerCard';
import { SquadSummary } from './SquadSummary';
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
export function SquadDetail({ inspected, onClose }: { inspected: PlacedSquad; onClose: () => void }) {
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

  const { owner, squad, members } = inspected;
  const { name, color } = usePlayer(owner);
  const title = `Escuadrón ${squad} · ${name}`;
  // Con un solo Pokémon, su carta ya es la suma; en el E siempre está además el personaje.
  const units = unitsOf(inspected);
  const summed = units.length > 1 || squad === 'E';

  return (
    <div className="squad-detail">
      <div
        className={summed ? 'squad-box wide' : 'squad-box'}
        role="dialog"
        aria-label={title}
        style={{ borderColor: color }}
      >
        <header>
          <h2 style={{ color: color }}>{title}</h2>
          <button type="button" onClick={onClose} autoFocus>
            Cerrar
          </button>
        </header>
        <div className="squad-content">
          {summed && <SquadSummary members={units} color={color} />}
          <Members members={members} trainers={trainersOf(inspected)} />
        </div>
      </div>
    </div>
  );
}
