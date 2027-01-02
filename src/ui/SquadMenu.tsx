import { useEffect } from 'react';
import type { AbilityEntry, AbilityId } from '../domain/abilities';
import type { Task } from '../domain/summon';

export const TASK_NAME: Record<Task, string> = { excavar: 'Excavar', derrumbar: 'Derrumbar' };
/** Aclara por qué la habilidad única del personaje está apagada. */
const SPENT = 'Ya usaste esta habilidad. Solo se puede usar una vez por partida.';
const TASK_ONGOING: Record<Task, string> = { excavar: 'excavando', derrumbar: 'derrumbando' };

/** Menú contextual de un escuadrón, donde se hizo clic derecho. Se cierra con Esc o con un clic afuera. */
export function SquadMenu({
  title,
  x,
  y,
  invoke,
  onInvoke,
  release,
  onRelease,
  train,
  onTrain,
  combat,
  onCombat,
  canMove,
  moveNote,
  usedNote,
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
  abilitySpent,
  abilities,
  onAbility,
  onClose,
}: {
  title: string;
  x: number;
  y: number;
  /** «Invocar»: solo en el E; `false` si ya no puede. */
  invoke?: boolean;
  onInvoke: () => void;
  /** «Soltar»: solo en el E; `false` si no hay a quién. */
  release?: boolean;
  onRelease: () => void;
  /** «Entrenar»: solo en el E; `false` si ya actuó o caminó. */
  train?: boolean;
  onTrain: () => void;
  /** «Combatir»: solo con un enemigo al lado; `false` si no puede. */
  combat?: boolean;
  onCombat: () => void;
  canMove: boolean;
  /** Por qué no puede moverse, si gastó el movimiento o está trabado. */
  moveNote?: string;
  /** Por qué no le queda la acción principal de este turno. */
  usedNote?: string;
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
  /** El jugador ya gastó la habilidad única de su personaje. */
  abilitySpent?: boolean;
  /** Las cartas del escuadrón con «Habilidad»; usarla es la acción principal. */
  abilities: readonly AbilityEntry[];
  onAbility: (id: AbilityId) => void;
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
      style={{ left: Math.min(x, window.innerWidth - 160), top: Math.min(y, window.innerHeight - 200 - 44 * abilities.length) }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <p>{title}</p>
      {invoke !== undefined && (
        <button type="button" role="menuitem" disabled={!invoke} onClick={onInvoke} autoFocus={invoke}>
          Invocar{!invoke && usedNote && ` (${usedNote})`}
        </button>
      )}
      {train !== undefined && (
        <button type="button" role="menuitem" disabled={!train} onClick={onTrain}>
          Entrenar{!train && ` (${usedNote ?? 'ya se movió'})`}
        </button>
      )}
      {release !== undefined && (
        <button type="button" role="menuitem" disabled={!release} onClick={onRelease}>
          Soltar
        </button>
      )}
      {combat !== undefined && (
        <button type="button" role="menuitem" disabled={!combat} onClick={onCombat}>
          Combatir{!combat && usedNote && ` (${usedNote})`}
        </button>
      )}
      <button type="button" role="menuitem" disabled={!canMove} onClick={onMove} autoFocus={!invoke}>
        Mover{moveNote && ` (${moveNote})`}
      </button>
      {split !== undefined && (
        <button type="button" role="menuitem" disabled={!split} onClick={onSplit}>
          Separar
        </button>
      )}
      {tasks.map((option) => (
          <button key={option} type="button" role="menuitem" disabled={usedNote !== undefined} onClick={() => onTask(option)}>
            {task === option && !usedNote ? `Continuar ${TASK_ONGOING[option]}` : TASK_NAME[option]}
            {usedNote && ` (${usedNote})`}
          </button>
        ))}
      {abilities.map(({ id, label, note }) => (
        <button key={label} type="button" role="menuitem" disabled={!id} title={note} onClick={() => onAbility(id!)}>
          {label}
          {note && <small> ({note})</small>}
        </button>
      ))}
      {teleport !== undefined && (
        <button type="button" role="menuitem" disabled={!teleport} title={abilitySpent ? SPENT : undefined} onClick={onTeleport}>
          Teletransportarse
        </button>
      )}
      {rocket !== undefined && (
        <button type="button" role="menuitem" disabled={!rocket} title={abilitySpent ? SPENT : undefined} onClick={onRocket}>
          Dividirse en Equipo Rocket
        </button>
      )}
    </div>
  );
}
