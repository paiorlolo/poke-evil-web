/** Quién es quién entre las cartas con habilidad, y las reglas que esas habilidades imponen al tablero. */
import { key, type GameMap } from './board';
import { neighbors } from './hex';
import type { Owner } from './players';
import { unitsOf, type PlacedSquad } from './summon';
import type { Unit } from './trainer';

const is = (name: string) => (unit: Unit) => unit.deck === 'pokeball' && unit.name === name;

export const isOnix = is('Onix');
export const isSalazzle = is('Salazzle');
export const isMrMime = is('Mr. Mime');
export const isDarkrai = is('Darkrai');
export const isPsyduck = is('Psyduck');

export const has = (squad: PlacedSquad, which: (unit: Unit) => boolean) => unitsOf(squad).some(which);

/** Montaña que se puede atravesar: ni la roca indestructible, ni portales, ni fogatas. */
export const isRock = (id: string, map: GameMap) =>
  !map.tunnels.has(id) && !map.bedrock.has(id) && !map.portals.has(id) && !map.camps.has(id) && map.cells.some((cell) => key(cell) === id);

/** «Escurridizo» activado: se mete en la montaña solo si no va nadie más que Salazzle. */
export const canBurrow = (squad: PlacedSquad) => !!squad.slither && unitsOf(squad).every(isSalazzle);

/** «Psyduck está demasiado confundido»: su escuadrón no se mueve este turno. */
export const isConfused = (squad: PlacedSquad) => !!squad.confused && has(squad, isPsyduck);

/**
 * «Fear»: con la habilidad activada, los chicos y medianos ajenos no pueden acercarse a los hexágonos pegados a
 * Darkrai.
 */
export function feared(id: string, owner: Owner, moving: readonly Unit[], placed: ReadonlyMap<string, PlacedSquad>): boolean {
  if (!moving.some((unit) => unit.size === 'chico' || unit.size === 'mediano')) return false;
  const [q, r] = id.split(',').map(Number) as [number, number];
  return neighbors({ q, r }).some((hex) => {
    const there = placed.get(key(hex));
    return !!there?.fear && there.owner !== owner && has(there, isDarkrai);
  });
}
