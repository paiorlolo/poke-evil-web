import { describe, expect, it } from 'vitest';
import { drawTile, EXCAVATION_CARDS, farthest, queuedEvent, shapeOf, type ExcavationCard } from './excavationDeck';

const tiles = EXCAVATION_CARDS.filter((card) => card.kind === 'loseta');

describe('mazo de excavación', () => {
  it('tiene las cartas de la planilla', () => {
    const count: Record<string, number> = {};
    for (const card of tiles) count[card.shape] = (count[card.shape] ?? 0) + 1;
    expect(count).toEqual({
      Gruta: 4, Recodo: 4, 'Túnel': 12, 'Antecámara': 4, 'Gran Corredor': 4, 'Sala del trono': 2, Sagrario: 2, Templo: 2,
    });
    expect(EXCAVATION_CARDS.length - tiles.length).toBe(7);
    expect(tiles.every((card) => shapeOf(card) !== undefined)).toBe(true);
  });

  it('los eventos salen antes de la loseta', () => {
    const event = EXCAVATION_CARDS.find((card) => card.kind === 'unown')!;
    const deck: ExcavationCard[] = [tiles[0]!, event];
    expect(drawTile(deck)).toMatchObject({ card: tiles[0], events: [event], rest: [] });
    expect(queuedEvent(event as never, 1).deck).toBe('excavacion');
  });

  it('agotado, se vuelve a mezclar', () => {
    expect(drawTile([]).card.kind).toBe('loseta');
  });

  it('la carta va al hexágono libre más lejano', () => {
    expect(farthest(['1,0', '2,0', '3,0'], '0,0', (id) => id === '3,0')).toBe('2,0');
  });
});
