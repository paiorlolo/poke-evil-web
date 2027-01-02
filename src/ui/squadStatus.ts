import type { Squad } from '../domain/squads';

export interface SquadStatus {
  moved: boolean;
  acted: boolean;
  blocked: boolean;
}

export type SquadStatuses = Partial<Record<Squad, SquadStatus>>;

export const describe = ({ moved, acted, blocked }: SquadStatus) =>
  `${blocked ? 'bloqueado' : moved ? 'ya se movió' : 'puede moverse'}, ${acted ? 'acción usada' : 'con acción'}`;
