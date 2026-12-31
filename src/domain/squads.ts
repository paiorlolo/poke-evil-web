import type { Size } from './cards';

import type { PlayerId } from './players';

/** Escuadrones que tiene todo jugador, en el orden en que se muestran. */
export const SQUADS = ['E', '1', '2', '3', '4', '5'] as const;
/** El séptimo, solo para Giovanni. */
export const EXTRA_SQUAD = '6';
export type Squad = (typeof SQUADS)[number] | typeof EXTRA_SQUAD;

export function squadsFor(extraSquad: boolean): readonly Squad[] {
  return extraSquad ? [...SQUADS, EXTRA_SQUAD] : SQUADS;
}

/** El escuadrón E siempre está en juego. */
export function isInPlay(squad: Squad, inPlay: readonly Squad[]): boolean {
  return squad === 'E' || inPlay.includes(squad);
}

/** El primer escuadrón que no está en juego: el que se crea al invocar. `undefined` si no queda ninguno. */
export function nextSquad(inPlay: readonly Squad[], extraSquad: boolean): Squad | undefined {
  return squadsFor(extraSquad).find((squad) => !isInPlay(squad, inPlay));
}

/** El personaje forma el escuadrón E y ocupa lugar en él como un Pokémon chico. */
export const TRAINER_SIZE: Size = 'chico';

/** Lugar que ocupa cada tamaño; los ínfimos no ocupan. */
const ROOM: Record<Size, number> = { infimo: 0, chico: 1, mediano: 2, grande: 3 };
/** Entran 3 chicos, 1 chico y 1 mediano, o 1 grande; más los ínfimos que se quiera. */
const CAPACITY = 3;

/** Si un Pokémon de tamaño `size` cabe en un escuadrón con integrantes de los tamaños `members`. */
export function fits(members: readonly Size[], size: Size): boolean {
  return members.reduce((used, member) => used + ROOM[member], ROOM[size]) <= CAPACITY;
}

/** El integrante más grande, que representa al escuadrón en el mapa; a igual tamaño, el que entró antes. */
export function largest<T extends { size: Size }>(members: readonly T[]): T {
  return members.reduce((best, member) => (ROOM[member.size] > ROOM[best.size] ? member : best));
}

/** Un escuadrón identificado por su dueño y su número. */
export interface SquadRef {
  owner: PlayerId;
  squad: Squad;
}

/** Si dos grupos de integrantes caben en un mismo escuadrón. */
export function fitsTogether(a: readonly Size[], b: readonly Size[]): boolean {
  return [...a, ...b].reduce((room, size) => room + ROOM[size], 0) <= CAPACITY;
}
