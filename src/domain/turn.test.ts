import { describe, expect, it } from 'vitest';
import { key, type GameMap } from './board';
import { canStop, extendPath, forcedCombats, isBlocked, moveSquad, reachable, splitSquad, splitTargets, releasable, release, remainingMovement, walkSquad, canTrain, train } from './move';
import { giveBall, newTurn, summonInto, type PlacedSquad } from './summon';
import { SAMPLE_DISCARDS } from './cards';
import { drawOptions, tradeOptions } from './trade';

/** Un pasillo recto de ocho hexágonos, con un portal en el tercero. */
const hex = (q: number, r = 0) => key({ q, r });
const map: GameMap = {
  cols: 8,
  rows: 2,
  cells: [0, 1, 2, 3, 4, 5, 6, 7].flatMap((q) => [{ q, r: 0 }, { q, r: 1 }]),
  tunnels: new Set([0, 1, 3, 4, 5, 6, 7].map((q) => hex(q))),
  bedrock: new Set(),
  portals: new Set([hex(2)]),
  camps: new Map(),
  trainers: new Map(),
};
const mine: PlacedSquad = { owner: 'p1', squad: 'E', members: [], trainers: ['brock'] };
const enemy: PlacedSquad = { owner: 'p2', squad: 'E', members: [], trainers: ['koga'] };

describe('portales de aparición', () => {
  const placed = new Map([[hex(0), mine]]);

  it('se atraviesan pero no sirven de destino', () => {
    const paths = reachable(hex(0), placed, map);
    expect(paths.get(hex(3))).toEqual([hex(0), hex(1), hex(2), hex(3)]);
    expect(canStop(hex(2), map)).toBe(false);
  });
});

describe('movimiento del turno', () => {
  it('se frena junto a un enemigo y los dos quedan trabados', () => {
    const placed = new Map([[hex(3), mine], [hex(6), enemy]]);
    const paths = reachable(hex(3), placed, map);
    expect(paths.has(hex(5))).toBe(true);
    expect(paths.has(hex(7))).toBe(false);
    expect(extendPath(paths.get(hex(5))!, hex(5, 1), hex(3), placed, map)).not.toContain(hex(5, 1));
    const after = walkSquad(hex(3), hex(5), 2, placed).placed;
    expect(after.get(hex(5))).toMatchObject({ moved: true, blocked: true });
    expect(isBlocked(hex(5), after)).toBe(true);
    expect(isBlocked(hex(6), after)).toBe(true);
    expect(forcedCombats('p2', after)).toMatchObject([{ squad: { squad: 'E' }, foes: [{ owner: 'p1' }] }]);
  });

  it('deja de estar bloqueado cuando el enemigo se va', () => {
    const placed = new Map([[hex(5), { ...mine, blocked: true }]]);
    expect(isBlocked(hex(5), placed)).toBe(false);
    expect(reachable(hex(5), placed, map).size).toBeGreaterThan(1);
  });

  it('es uno solo', () => {
    const after = walkSquad(hex(0), hex(1), 1, new Map([[hex(0), mine]])).placed;
    expect(reachable(hex(1), after, map).size).toBe(1);
  });

  it('lo gastado pasa a quien recibe figuras', () => {
    const spent = { ...mine, squad: '1' as const, moved: true, acted: true, trainers: ['koga' as const, 'sabrina' as const] };
    const split = splitSquad(hex(3), 0, hex(4), '2', new Map([[hex(3), spent]]));
    expect(split.get(hex(4))).toMatchObject({ moved: true, acted: true });
    const joined = moveSquad(hex(4), hex(3), split).placed;
    expect(joined.get(hex(3))).toMatchObject({ moved: true, acted: true });
  });
});

describe('invocar', () => {
  const card = Object.values(SAMPLE_DISCARDS)[0]!;
  const start = () => new Map([[hex(3), mine]]);

  it('gasta la acción del E y el nuevo puede moverse y actuar', () => {
    const after = summonInto(card, hex(4), 'p1', '1', start());
    expect(after.get(hex(3))).toMatchObject({ acted: true });
    expect(after.get(hex(4))!.acted).toBeUndefined();
    expect(reachable(hex(4), after, map).size).toBeGreaterThan(1);
  });

  it('si el E se movió antes o después, el invocado no se mueve', () => {
    const before = summonInto(card, hex(4), 'p1', '1', new Map([[hex(3), { ...mine, moved: true, steps: 1 }]]));
    expect(before.get(hex(4))).toMatchObject({ moved: true });
    const after = walkSquad(hex(3), hex(1), 2, summonInto(card, hex(4), 'p1', '1', start())).placed;
    expect(after.get(hex(4))).toMatchObject({ moved: true });
  });

  it('si el invocado camina primero, el E se queda', () => {
    const after = walkSquad(hex(4), hex(5), 1, summonInto(card, hex(4), 'p1', '1', start())).placed;
    expect(reachable(hex(3), after, map).size).toBe(1);
  });

  it('uno que ya había caminado sigue con lo que le queda', () => {
    const squad: PlacedSquad = { owner: 'p1', squad: '1', members: [card], moved: true, steps: 1 };
    const after = summonInto(card, hex(4), 'p1', '2', new Map([[hex(3), mine], [hex(4), squad]]));
    expect(after.get(hex(4))!.moved).toBeUndefined();
    expect(remainingMovement(after.get(hex(4))!)).toBe(card.movement - 1);
  });

  it('en el propio E no le impide moverse, pero entonces lo invocado no se separa', () => {
    const after = summonInto(card, hex(3), 'p1', '1', start());
    expect(reachable(hex(3), after, map).size).toBeGreaterThan(1);
    expect(splitTargets(hex(3), 1, after, map).create).not.toHaveLength(0);
    const walked = walkSquad(hex(3), hex(4), 1, after).placed;
    expect(splitTargets(hex(4), 1, walked, map).create).toHaveLength(0);
  });

  it('separado del E sin haber caminado, puede actuar', () => {
    const split = splitSquad(hex(3), 1, hex(4), '1', summonInto(card, hex(3), 'p1', '1', start()));
    expect(split.get(hex(4))!.acted).toBeUndefined();
  });

  it('el turno nuevo devuelve todo', () => {
    const after = newTurn(summonInto(card, hex(4), 'p1', '1', start()));
    expect(after.get(hex(3))!.acted).toBeUndefined();
    expect(after.get(hex(4))!.received).toBeUndefined();
  });
});

describe('excavando', () => {
  const [digger, other] = [{ ...SAMPLE_DISCARDS.pokeball, dig: 2, size: 'chico' as const }, { ...SAMPLE_DISCARDS.superball, dig: undefined, size: 'chico' as const }];
  const digging: PlacedSquad = { owner: 'p1', squad: '1', members: [digger, other], task: 'excavar' };
  const at = (squad: PlacedSquad) => new Map([[hex(4), squad]]);

  it('no se mueve hasta terminar', () => {
    expect(reachable(hex(4), at(digging), map).size).toBe(1);
  });

  it('antes de trabajar pueden salir figuras, dejando quien excave', () => {
    expect(splitTargets(hex(4), 0, at(digging), map).create).toHaveLength(0);
    expect(splitTargets(hex(4), 1, at(digging), map).create).not.toHaveLength(0);
  });

  it('después de trabajar no sale nadie', () => {
    expect(splitTargets(hex(4), 1, at({ ...digging, acted: true }), map).create).toHaveLength(0);
  });
});

describe('recursos por escuadrón', () => {
  const card = { ...SAMPLE_DISCARDS.pokeball, cost: { pokeball: 1 } };
  const rich = { ...mine, balls: { pokeball: 2, superball: 0, ultraball: 0 } };

  it('paga el E y la ball ganada va a él', () => {
    const after = summonInto(card, hex(4), 'p1', '1', new Map([[hex(3), rich]]));
    expect(after.get(hex(3))!.balls!.pokeball).toBe(1);
    expect(after.get(hex(4))!.balls).toBeUndefined();
    expect(giveBall('p1', 'superball', after).get(hex(3))!.balls!.superball).toBe(1);
  });

  it('al juntarse se suman', () => {
    const squad: PlacedSquad = { owner: 'p1', squad: '1', members: [card], balls: { pokeball: 1, superball: 1, ultraball: 0 } };
    const after = moveSquad(hex(4), hex(3), new Map([[hex(3), rich], [hex(4), squad]])).placed;
    expect(after.get(hex(3))!.balls).toEqual({ pokeball: 3, superball: 1, ultraball: 0 });
  });
});

describe('soltar', () => {
  const card = { ...SAMPLE_DISCARDS.pokeball, cost: { pokeball: 2 } };
  const home = { ...mine, balls: { pokeball: 0, superball: 0, ultraball: 0 } };
  const squad: PlacedSquad = { owner: 'p1', squad: '1', members: [card], balls: { pokeball: 0, superball: 3, ultraball: 0 } };

  it('lo hace el E con los adyacentes, no con los lejanos ni los ajenos', () => {
    const placed = new Map([[hex(3), home], [hex(4), squad], [hex(6), { ...squad, squad: '2' as const }], [hex(3, 1), { ...squad, owner: 'p2' as const }]]);
    expect(releasable(hex(3), placed).map(({ spot }) => spot)).toEqual([hex(4)]);
  });

  it('cobra el coste y, si el escuadrón queda vacío, libera su número y sus balls', () => {
    const result = release(hex(3), hex(4), 0, new Map([[hex(3), home], [hex(4), squad]]));
    expect(result.freed).toBe('1');
    expect(result.placed.has(hex(4))).toBe(false);
    expect(result.placed.get(hex(3))!.balls).toEqual({ pokeball: 2, superball: 3, ultraball: 0 });
  });

  it('los starters no se sueltan', () => {
    const starter = { ...card, deck: undefined };
    expect(releasable(hex(3), new Map([[hex(3), { ...home, members: [starter] }]]))).toHaveLength(0);
  });
});

describe('robo del turno y entrenar', () => {
  it('la carta del turno se descarta por un solo tipo de su coste', () => {
    const card = { ...SAMPLE_DISCARDS.ultraball, cost: { superball: 1, ultraball: 2 } };
    expect(drawOptions(card)).toEqual([
      { ball: 'superball', amount: 1 },
      { ball: 'ultraball', amount: 2 },
    ]);
  });

  it('la robada del descarte o al entrenar no se entrega por recursos', () => {
    expect(tradeOptions({ ...SAMPLE_DISCARDS.pokeball, noTrade: true })).toEqual([]);
  });

  it('entrenar pide no haber caminado y deja sin movimiento ni acción', () => {
    expect(canTrain(hex(3), new Map([[hex(3), { ...mine, steps: 1 }]]))).toBe(false);
    const after = train(hex(3), new Map([[hex(3), mine]]));
    expect(reachable(hex(3), after, map).size).toBe(1);
    expect(after.get(hex(3))).toMatchObject({ acted: true, moved: true });
  });
});
