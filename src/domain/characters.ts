import type { Unit } from './trainer';

export type CharacterId = 'brock' | 'giovanni' | 'koga' | 'sabrina' | 'blaine';

/** Personaje elegible. Su habilidad por ahora es solo texto: no se resuelve en la partida. */
export interface Character {
  id: CharacterId;
  name: string;
  items: number;
  uses: number;
  /** Alcance de sus hechizos; sin él no los lanza a distancia. */
  casting?: number;
  ability: { timing: string; text: string; effect?: string };
  /** `true` si la habilidad es permanente; si no, se usa una vez por partida. */
  permanent: boolean;
  /** Da un escuadrón más (el 6). */
  extraSquad?: boolean;
}

/** Lo que comparten todos los personajes. */
export const TRAINER_MOVEMENT = 3;
export const TRAINER_STAT = 12;
export const ROCKET_STAT = 6;
export const TRAINER_KEYWORDS = ['Agitado', 'Pícaro', 'Alegre'] as const;

const ONCE = 'Una vez por partida';

export const CHARACTERS: readonly Character[] = [
  {
    id: 'brock',
    name: 'Brock',
    items: 4,
    uses: 4,
    ability: { timing: 'Habilidad permanente', text: 'Puede transportar y utilizar hasta 4 objetos.' },
    permanent: true,
  },
  {
    id: 'koga',
    name: 'Koga',
    items: 2,
    uses: 2,
    casting: 5,
    ability: {
      timing: ONCE,
      text: 'Puede teletransportarse a una distancia máxima de 5 espacios (incluso a través de áreas no excavadas). Debe materializarse en un espacio excavado.',
    },
    permanent: false,
  },
  {
    id: 'sabrina',
    name: 'Sabrina',
    items: 2,
    uses: 2,
    casting: 3,
    ability: {
      timing: ONCE,
      text: 'Utilizando el poder de su psiquis, puede tomar el control permanente de una escuadra enemiga (excepto que contengan a otro Entrenador Pokémon) en un rango de hasta 3 espacios.',
    },
    permanent: false,
  },
  {
    id: 'blaine',
    name: 'Blaine',
    items: 2,
    uses: 2,
    casting: 1,
    ability: {
      timing: ONCE,
      text: 'Invocando el poder del fuego, puede destruir todo en un casilla en un rango de 1 espacio.',
    },
    permanent: false,
  },
  {
    id: 'giovanni',
    name: 'Giovanni',
    extraSquad: true,
    items: 2,
    uses: 2,
    ability: {
      timing: ONCE,
      text: 'Puede dividirse en los dos miembros del Equipo Rocket (Jessie y James). Para ello, debe haber una carta de control disponible.',
      effect: 'No puede volver a su forma original una vez dividido.',
    },
    permanent: false,
  },
];

/** Los dos en que se divide Giovanni. */
export const ROCKET = ['james', 'jessie'] as const;
export type RocketId = (typeof ROCKET)[number];
/** Cualquiera que pueda estar en un escuadrón como entrenador. */
export type TrainerId = CharacterId | RocketId;

const ROCKET_NAME: Record<RocketId, string> = { james: 'James', jessie: 'Jessie' };
const isRocket = (id: TrainerId): id is RocketId => id === 'james' || id === 'jessie';

export const characterOf = (id: CharacterId) => CHARACTERS.find((character) => character.id === id)!;

/** Lo que aporta un entrenador a su escuadrón. */
export function trainerUnit(id: TrainerId): Unit {
  const rocket = isRocket(id);
  const { name, items, uses, casting, ability } = rocket
    ? { name: ROCKET_NAME[id], items: 1, uses: 1, casting: undefined, ability: undefined }
    : characterOf(id);
  const all = rocket ? ROCKET_STAT : TRAINER_STAT;
  return {
    name,
    size: 'chico',
    movement: TRAINER_MOVEMENT,
    items,
    uses,
    ...(casting !== undefined && { reach: { kind: 'magia' as const, range: casting } }),
    magic: true,
    stats: { atq: all, vit: all, defEsp: all, vel: all, def: all, atqEsp: all },
    keywords: TRAINER_KEYWORDS,
    ...(ability && { ability }),
  };
}
