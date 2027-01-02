import { describe, expect, it } from 'vitest';
import { DIE_SIDES, rollDie } from './dice';

describe('d12', () => {
  it('va del 1 al 12', () => {
    expect(rollDie(DIE_SIDES, () => 0)).toBe(1);
    expect(rollDie(DIE_SIDES, () => 0.5)).toBe(7);
    expect(rollDie(DIE_SIDES, () => 0.999999)).toBe(12);
  });
});
