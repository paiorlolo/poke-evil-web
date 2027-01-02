import { describe, expect, it } from 'vitest';
import { FOUR_PLAYER_MAP as map, key } from './board';
import { SAMPLE_HAND } from './cards';
import { addNeutral, awayFrom, hexOf, march, retreat, tileSpawn, twoAway, vacant } from './excavationEffects';
import { distance, neighbors } from './hex';
import type { PlacedSquad } from './summon';

const card = { ...SAMPLE_HAND[0]!, movement: 2, size: 'chico' as const };
const squad = (owner: PlacedSquad['owner']): PlacedSquad => ({ owner, squad: '1', members: [card], trainers: [] });
const start = [...map.tunnels].find((id) => vacant(id, new Map(), map) && neighbors(hexOf(id)).filter((n) => map.tunnels.has(key(n))).length >= 2)!;

describe('efectos de excavación', () => {
  it('la tirada da balls o una carta, sin contar eventos', () => {
    const decks = { pokeball: [card], superball: [], ultraball: [], masterball: [] };
    expect(tileSpawn(decks, () => 0).balls).toEqual({ pokeball: 1, superball: 0, ultraball: 0 });
    const values = [0.9, 0];
    expect(tileSpawn(decks, () => values.shift()!).card).toBe(card);
  });

  it('un neutral se suma al que haya si entra', () => {
    const { placed, spot } = addNeutral(new Map([[start, squad('neutral')]]), card, start, map);
    expect(spot).toBe(start);
    expect(placed.get(start)!.members).toHaveLength(2);
  });

  it('los neutrales avanzan hacia el portal', () => {
    const goal = [...map.portals][0]!;
    const far = [...map.tunnels].filter((id) => vacant(id, new Map(), map)).sort((a, b) => distance(hexOf(b), hexOf(goal)) - distance(hexOf(a), hexOf(goal)))[0]!;
    const result = march(new Map([[far, squad('neutral')]]), goal, map);
    expect(result.has(far)).toBe(false);
    expect(result.size).toBe(1);
  });

  it('los excavadores huyen lejos del Pokémon', () => {
    const threat = twoAway(start, new Map([[start, squad('p1')]]), map)!;
    const { to } = retreat(start, threat, new Map([[start, squad('p1')], [threat, squad('neutral')]]), map);
    expect(distance(hexOf(to), hexOf(threat))).toBeGreaterThanOrEqual(2);
  });

  it('a n espacios de un portal', () => {
    const portal = [...map.portals][0]!;
    expect(awayFrom([portal], 3, map).every((id) => distance(hexOf(id), hexOf(portal)) === 3)).toBe(true);
  });
});
