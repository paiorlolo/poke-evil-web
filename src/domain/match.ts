import { createPlayers, type Player } from './players';

/** Cómo se determina el Gigantamax; qué implica cada opción está por definir. */
export type Gigantamax = 'elegir' | 'aleatorio';
/** Porcentaje de muerte por colapso. */
export type CollapseDeath = 5 | 25;

/** Cuándo avanza la línea de tiempo. `turno` rige recién cuando existan los turnos. */
export type TimeAdvance = 'invocacion' | 'turno';

export interface Match {
  timeAdvance: TimeAdvance;
  players: readonly Player[];
  gigantamax: Gigantamax;
  collapseDeath: CollapseDeath;
  /** Partida de pruebas: robar, moverse y actuar sin límite, con recursos de sobra. */
  free?: boolean;
  /** Antes del primer turno se muestran las tiradas de aparición de cada portal. */
  opening?: boolean;
}

/** La partida rápida: cuatro jugadores. */
export const QUICK_MATCH: Match = {
  players: createPlayers([
    { character: 'brock', color: 'rojo' },
    { character: 'giovanni', color: 'amarillo' },
    { character: 'koga', color: 'azul' },
    { character: 'sabrina', color: 'verde' },
  ]),
  timeAdvance: 'invocacion',
  gigantamax: 'aleatorio',
  collapseDeath: 5,
};
