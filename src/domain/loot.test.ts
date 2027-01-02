import { describe, expect, it } from 'vitest';
import { drop, take, type Floor } from './loot';

const berry = { kind: 'baya' as const, name: 'Baya' };

describe('botín', () => {
  it('lleva letra solo si tiene cartas, en orden', () => {
    let floor: Floor = drop(new Map(), 'a', { pokeball: 2 });
    floor = drop(floor, 'b', {}, [berry]);
    floor = drop(floor, 'c', {}, [berry]);
    expect([...floor.values()].map((pile) => pile.letter)).toEqual([undefined, 'A', 'B']);
    expect(drop(floor, 'd', { pokeball: 0 })).toBe(floor);
  });

  it('lo que se deja queda; sin cartas vuelven a verse las balls', () => {
    const floor = drop(new Map(), 'a', { pokeball: 2, superball: 1 }, [berry]);
    const some = take(floor, 'a', { balls: ['pokeball'], cards: [0] });
    expect(some.balls.pokeball).toBe(2);
    expect(some.cards).toEqual([berry]);
    expect(some.floor.get('a')).toEqual({ balls: { pokeball: 0, superball: 1, ultraball: 0 }, cards: [] });
    expect(take(some.floor, 'a', { balls: ['superball'], cards: [] }).floor.has('a')).toBe(false);
  });
});
