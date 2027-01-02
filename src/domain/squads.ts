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

/** Lo que se mira de cada figura para saber si entra; con el tamaño alcanza si no trae reglas propias. */
export type Slot = Size | { size: Size; name?: string; region?: string };

const slot = (value: Slot) => (typeof value === 'string' ? { size: value } : value);

/**
 * Si las figuras pueden formar un escuadrón. Con Lilligant, los demás de Hisui no ocupan lugar; con Graveler entra
 * además un segundo chico, si al menos uno de los chicos es de Alola.
 */
function holds(values: readonly Slot[]): boolean {
  const units: { size: Size; name?: string; region?: string }[] = values.map(slot);
  const lilligant = units.find((unit) => unit.name === 'Lilligant' && unit.region === 'Hisui');
  const used = units.reduce((total, unit) => total + (lilligant && unit !== lilligant && unit.region === 'Hisui' ? 0 : ROOM[unit.size]), 0);
  const small = units.filter((unit) => unit.size === 'chico');
  const graveler = units.some((unit) => unit.name === 'Graveler' && unit.region === 'Alola');
  const extra = graveler && small.length >= 2 && small.some((unit) => unit.region === 'Alola') ? 1 : 0;
  return used <= CAPACITY + extra;
}

/** Si la figura `extra` cabe en un escuadrón con integrantes `members`. */
export function fits(members: readonly Slot[], extra: Slot): boolean {
  return holds([...members, extra]);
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
export function fitsTogether(a: readonly Slot[], b: readonly Slot[]): boolean {
  return holds([...a, ...b]);
}
