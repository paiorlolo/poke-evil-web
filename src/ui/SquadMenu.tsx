import { useEffect } from 'react';
import type { Task } from '../domain/summon';

export const TASK_NAME: Record<Task, string> = { excavar: 'Excavar', derrumbar: 'Derrumbar' };

/** Menú contextual de un escuadrón, donde se hizo clic derecho. Se cierra con Esc o con un clic afuera. */
export function SquadMenu({
  title,
  x,
  y,
  canMove,
  onMove,
  tasks,
  task,
  onTask,
  split,
  onSplit,
  rocket,
  onRocket,
  teleport,
  onTeleport,
  onClose,
}: {
  title: string;
  x: number;
  y: number;
  canMove: boolean;
  onMove: () => void;
  /** Las tareas que el terreno y el escuadrón permiten. */
  tasks: readonly Task[];
  /** Lo que ya está haciendo: no se puede volver a elegir. */
  task?: Task;
  onTask: (task: Task) => void;
  /** «Separar»: no está si no corresponde; `false` si no hay a dónde ir. */
  split?: boolean;
  onSplit: () => void;
  /** «Dividirse en Equipo Rocket»: solo con Giovanni; `false` si no se puede. */
  rocket?: boolean;
  onRocket: () => void;
  /** «Teletransportarse»: solo con Koga; `false` si ya la usó o no hay a dónde. */
  teleport?: boolean;
  onTeleport: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onPress = (e: PointerEvent) => !(e.target as Element).closest('.squad-menu') && onClose();
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
    };
  }, [onClose]);

  return (
    <div
      className="squad-menu"
      role="menu"
      aria-label={title}
      // Sin salirse de la pantalla.
      style={{ left: Math.min(x, window.innerWidth - 160), top: Math.min(y, window.innerHeight - 200) }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <p>{title}</p>
      <button type="button" role="menuitem" disabled={!canMove} onClick={onMove} autoFocus>
        Mover
      </button>
      {split !== undefined && (
        <button type="button" role="menuitem" disabled={!split} onClick={onSplit}>
          Separar
        </button>
      )}
      {tasks.map((option) => (
          <button key={option} type="button" role="menuitem" disabled={task === option} onClick={() => onTask(option)}>
            {TASK_NAME[option]}
          </button>
        ))}
      {teleport !== undefined && (
        <button type="button" role="menuitem" disabled={!teleport} onClick={onTeleport}>
          Teletransportarse
        </button>
      )}
      {rocket !== undefined && (
        <button type="button" role="menuitem" disabled={!rocket} onClick={onRocket}>
          Dividirse en Equipo Rocket
        </button>
      )}
    </div>
  );
}
