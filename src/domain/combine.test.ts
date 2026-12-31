import { describe, expect, it } from 'vitest';
import { SAMPLE_HAND } from './cards';
import { combine } from './combine';

const [corsola, abra, onix, mew] = SAMPLE_HAND;

describe('atributos de un escuadrón', () => {
  it('suma stats, mochila, usos y excavación, y se mueve como el más lento', () => {
    const squad = combine([abra!, onix!, mew!]);
    expect(squad.stats).toEqual({ atq: 9, vit: 11, defEsp: 10, vel: 14, def: 12, atqEsp: 12 });
    expect(squad).toMatchObject({ movement: 2, items: 1, uses: 1, dig: 5, magic: true });
  });

  it('toma el mayor alcance de cada tipo', () => {
    expect(combine([corsola!, abra!])).toMatchObject({ ranged: 3, casting: 4 });
  });

  it('deja sin definir lo que nadie tiene y no repite palabras clave', () => {
    const squad = combine([onix!, onix!]);
    expect([squad.items, squad.uses, squad.ranged, squad.casting]).toEqual([undefined, undefined, undefined, undefined]);
    expect(squad.keywords).toEqual(['Roca', 'Serpiente']);
  });
});
