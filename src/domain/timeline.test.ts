import { describe, expect, it } from 'vitest';
import { advance, timelineSteps } from './timeline';

describe('línea de tiempo', () => {
  it('tiene 15 pasos con cuatro jugadores y 17 con dos o tres', () => {
    expect([2, 3, 4].map(timelineSteps)).toEqual([17, 17, 15]);
  });

  it('avanza de a uno y no pasa del último', () => {
    expect(advance(1, 4)).toBe(2);
    expect(advance(15, 4)).toBe(15);
  });
});
