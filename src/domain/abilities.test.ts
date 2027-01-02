import { describe, expect, it } from 'vitest';
import { abilitiesOf, discounts, endAbilities, pull, pullTargets, useAbility } from './abilities';
import { FOUR_PLAYER_MAP, key } from './board';
import { neighbors } from './hex';
import { reachable, splitTargets, walkSquad } from './move';
import { POKEBALL_CARDS } from './pokeballCards';
import { fitsTogether } from './squads';
import { initialSquads, unitsOf, type PlacedSquad } from './summon';
import { feared, isRock } from './traits';

const card = (name: string) => POKEBALL_CARDS.find((other) => other.name === name)!;
const map = FOUR_PLAYER_MAP;
const [home] = [...initialSquads()][0]!;
const hexOf = (id: string) => {
  const [q, r] = id.split(',').map(Number) as [number, number];
  return { q, r };
};
const around = (id: string) => neighbors(hexOf(id)).map(key);
const squadOf = (names: string[], extra: Partial<PlacedSquad> = {}): PlacedSquad => ({
  owner: 'p1',
  squad: '1',
  members: names.map(card),
  trainers: [],
  ...extra,
});
/** Un hexágono excavado con montaña al lado. */
const [spot, rock] = [...map.tunnels]
  .filter((id) => !map.camps.has(id) && !map.portals.has(id))
  .flatMap((id) => around(id).filter((other) => isRock(other, map)).map((other) => [id, other] as const))[0]!;

describe('armado de escuadrones', () => {
  it('Graveler admite dos chicos si uno es de Alola', () => {
    expect(fitsTogether([card('Graveler')], [card('Rattata'), card('Zubat')])).toBe(true);
    expect(fitsTogether([card('Graveler')], [card('Corsola'), card('Zubat')])).toBe(false);
  });

  it('con Lilligant, los de Hisui no ocupan lugar', () => {
    expect(fitsTogether([card('Lilligant')], [card('Arcanine'), card('Zoroark'), card('Zubat')])).toBe(true);
    expect(fitsTogether([card('Arcanine')], [card('Zoroark')])).toBe(false);
  });

  it('no deja separar al que sostiene la regla', () => {
    const placed = new Map([[spot, squadOf(['Lilligant', 'Arcanine', 'Zoroark'])]]);
    expect(splitTargets(spot, 0, placed).create).toEqual([]);
  });
});

describe('habilidades', () => {
  it('Salazzle entra un solo paso en la montaña, y solo con la habilidad activada', () => {
    const placed = new Map([[spot, squadOf(['Salazzle'])]]);
    expect(reachable(spot, placed).has(rock)).toBe(false);
    const active = useAbility(spot, 'salazzle', placed);
    expect(reachable(spot, active).get(rock)).toEqual([spot, rock]);
    const inside = walkSquad(spot, rock, 1, active).placed;
    expect(reachable(rock, inside).size).toBe(1);
  });

  it('Fear cierra los hexágonos pegados a Darkrai para chicos y medianos ajenos', () => {
    const placed = useAbility(spot, 'darkrai', new Map([[spot, squadOf(['Darkrai'])]]));
    const next = around(spot)[0]!;
    expect(feared(next, 'p2', [card('Zubat')], placed)).toBe(true);
    expect(feared(next, 'p2', [card('Charizard')], placed)).toBe(false);
    expect(feared(next, 'p1', [card('Zubat')], placed)).toBe(false);
    expect(feared(next, 'p2', [card('Zubat')], endAbilities(placed, 'p2'))).toBe(true);
    expect(feared(next, 'p2', [card('Zubat')], endAbilities(placed, 'p1'))).toBe(false);
  });

  it('Onix atrae a un chico a un hexágono pegado y gasta su acción', () => {
    const far = map.cells.map(key).find((id) => map.tunnels.has(id) && !around(spot).includes(id) && around(spot).some((near) => around(near).includes(id)) && id !== spot)!;
    const placed = new Map([
      [spot, squadOf(['Onix'])],
      [far, squadOf(['Zubat', 'Corsola'], { owner: 'p2', squad: '2' })],
    ]);
    const [target] = pullTargets(spot, placed, map, () => true);
    expect(target!.spot).toBe(far);
    const to = around(spot).find((id) => map.tunnels.has(id) && !map.camps.has(id) && !map.portals.has(id))!;
    const after = pull(spot, far, 0, to, '3', placed);
    expect(unitsOf(after.get(to)!).map((unit) => unit.name)).toEqual(['Zubat']);
    expect(after.get(far)!.members).toHaveLength(1);
    expect(after.get(spot)!.acted).toBe(true);
  });

  it('lista en el menú cada carta con Habilidad, apagando las pasivas', () => {
    const entries = abilitiesOf(spot, new Map([[spot, squadOf(['Graveler', 'Zubat'])]]), map, () => true);
    expect(entries).toEqual([{ label: 'Habilidad de Graveler', note: 'pasiva: rige al armar el escuadrón' }]);
    expect(home).toBeTruthy();
  });

  it('descuenta un recurso a elección', () => {
    expect(discounts({ pokeball: 2, ultraball: 1 }).map((option) => option.cost)).toEqual([
      { pokeball: 1, ultraball: 1 },
      { pokeball: 2, ultraball: 0 },
    ]);
  });
});
