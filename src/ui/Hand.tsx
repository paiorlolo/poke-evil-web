import { useRef, useState, type CSSProperties, type Dispatch, type PointerEvent } from 'react';
import type { PokemonCard } from '../domain/cards';
import type { Player, PlayerId } from '../domain/players';
import { tradeBall, type TradeOffer } from '../domain/trade';
import { useCardPreview } from './CardPreview';
import { fanLayout, moveTo, slotAt } from './fan';
import { Card } from './Card';

/** Píxeles que hay que mover el puntero para que un clic pase a ser un arrastre. */
const DRAG_THRESHOLD = 5;

interface HandProps {
  /** De quién es la mano: el jugador en turno. */
  player: Player;
  cards: readonly PokemonCard[];
  /** Avisa qué carta está sobre los mazos y qué recurso daría, o `null`. */
  onOffer: Dispatch<TradeOffer | null>;
  onTrade: Dispatch<TradeOffer>;
  /** Avisa qué carta está sobre el mapa, o `null`. */
  onAim: Dispatch<PokemonCard | null>;
  /** La carta se soltó sobre el mapa. */
  onSummon: Dispatch<PokemonCard>;
  /** Se tomó una carta. */
  onGrab: () => void;
}

/** Mano del jugador en turno. */
export function Hand({ player, cards, onOffer, onTrade, onAim, onSummon, onGrab }: HandProps) {
  const { triggers, overlay, hide } = useCardPreview();
  /** Orden elegido por el jugador; las cartas no cambian de sitio en el DOM, solo de lugar en el abanico. */
  const [orders, setOrders] = useState<Partial<Record<PlayerId, readonly string[]>>>({});
  const order = orders[player.id] ?? [];
  const setOrder = (next: readonly string[]) => setOrders((current) => ({ ...current, [player.id]: next }));
  const [drag, setDrag] = useState<{ name: string; x: number; y: number; leaving: boolean } | null>(null);
  /** Carta presionada: de dónde partió el puntero, a qué distancia del centro y en qué punto de la carta. */
  const grab = useRef<{
    card: PokemonCard;
    startX: number;
    startY: number;
    fromCenter: number;
    origin: string;
    moved: boolean;
    /** Recurso que daría al soltarla, si está sobre los mazos. */
    offer: TradeOffer | null;
    /** Está sobre el mapa. */
    onBoard: boolean;
  } | null>(null);
  /** El orden sin las cartas que ya no están en la mano. */
  const inHand = cards.map((card) => card.name);
  // Las cartas recién robadas van al final.
  const present = [...order.filter((name) => inHand.includes(name)), ...inHand.filter((name) => !order.includes(name))];
  const fan = fanLayout(cards.length);
  /** Recién soltada: no se amplía hasta que el puntero salga y vuelva. */
  const dropped = useRef<string | null>(null);

  /** Centro de la mano y distancia en píxeles entre una carta y la siguiente. */
  const measure = (hand: HTMLUListElement) => {
    const rect = hand.getBoundingClientRect();
    const width = hand.querySelector('li')!.offsetWidth;
    return { center: rect.x + rect.width / 2, spacing: width * (1 - fan.overlap) };
  };

  const startDrag = (card: PokemonCard) => (e: PointerEvent<HTMLLIElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    hide();
    onGrab();
    const hand = e.currentTarget.parentElement as HTMLUListElement;
    const { center, spacing } = measure(hand);
    const box = e.currentTarget.getBoundingClientRect();
    const offset = fan.cards[present.indexOf(card.name)]!.offset;
    grab.current = {
      card,
      startX: e.clientX,
      startY: e.clientY,
      fromCenter: e.clientX - center - offset * spacing,
      origin: `${e.clientX - box.x}px ${e.clientY - box.y}px`,
      moved: false,
      offer: null,
      onBoard: false,
    };
    // La captura la toma la mano, que no se mueve mientras se arrastra.
    hand.setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: PointerEvent<HTMLUListElement>) => {
    const held = grab.current;
    if (!held) return;
    const y = e.clientY - held.startY;
    if (!held.moved && Math.hypot(e.clientX - held.startX, y) < DRAG_THRESHOLD) return;
    held.moved = true;
    const { center, spacing } = measure(e.currentTarget);
    const x = e.clientX - center - held.fromCenter;
    const zone = document.querySelector('.trade-zone')!.getBoundingClientRect();
    const overDecks = e.clientX < zone.right;
    // Un starter no se entrega: sobre los mazos sigue en la mano.
    const ball = overDecks ? tradeBall(held.card, (e.clientY - zone.top) / zone.height) : undefined;
    held.offer = ball ? { card: held.card, ball } : null;
    const board = document.querySelector('.board-panel')!.getBoundingClientRect();
    held.onBoard =
      !overDecks && e.clientX < board.right && e.clientY > board.top && e.clientY < board.bottom;
    const leaving = held.offer !== null || held.onBoard;
    // Sobre los mazos o el mapa la carta está saliendo de la mano: no se reordena.
    if (!leaving) {
      setOrder(moveTo(present, held.card.name, slotAt(x, cards.length, spacing)));
    }
    setDrag({ name: held.card.name, x, y, leaving });
    onOffer(held.offer);
    onAim(held.onBoard ? held.card : null);
  };

  const endDrag = () => {
    if (grab.current?.moved) dropped.current = grab.current.card.name;
    grab.current = null;
    setDrag(null);
    onOffer(null);
    onAim(null);
  };

  /** Solo al soltar se intercambia; una captura cancelada devuelve la carta. */
  const release = () => {
    const held = grab.current;
    if (held?.offer) onTrade(held.offer);
    if (held?.onBoard) onSummon(held.card);
    endDrag();
  };

  return (
    <section className="hand" aria-labelledby="hand-title">
      <div className="hand-head">
        <h2 id="hand-title" style={{ color: player.color }}>
          Mano de {player.name}
        </h2>
      </div>
      <ul
        className={drag ? 'dragging' : undefined}
        style={{ '--overlap': fan.overlap } as CSSProperties}
        onPointerMove={moveDrag}
        onPointerUp={release}
        onLostPointerCapture={endDrag}
      >
        {cards.map((card) => {
          const index = present.indexOf(card.name);
          const { offset, angle } = fan.cards[index]!;
          const dragged = drag?.name === card.name;
          const preview = triggers(card);
          return (
            <li
              key={card.name}
              className={dragged ? (drag.leaving ? 'dragged leaving' : 'dragged') : undefined}
              style={
                {
                  '--offset': offset,
                  '--angle': `${angle}deg`,
                  '--index': index,
                  '--drag-x': dragged ? `${drag.x}px` : undefined,
                  '--drag-y': dragged ? `${drag.y}px` : undefined,
                  '--grab': dragged ? grab.current?.origin : undefined,
                } as CSSProperties
              }
              {...preview}
              onPointerEnter={(e) => {
                if (dropped.current !== card.name) preview.onPointerEnter(e);
              }}
              onPointerLeave={() => {
                if (!grab.current) dropped.current = null;
                preview.onPointerLeave();
              }}
              onPointerDown={startDrag(card)}
            >
              <Card card={card} />
            </li>
          );
        })}
      </ul>
      {overlay}
    </section>
  );
}
