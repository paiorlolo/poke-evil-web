import { useState } from 'react';
import { COST_BALLS, type CostBall } from '../domain/cards';
import type { Choice, Pile } from '../domain/loot';
import { BallIcon } from './Resources';

const KIND = { mt: 'MT', baya: 'Baya' };

/** El contenido de un montón. Con `taker` se puede saquear; sin él solo se examina. */
export function LootDialog({
  pile,
  taker,
  onTake,
  onClose,
}: {
  pile: Pile;
  /** Quién puede llevárselo. */
  taker?: string;
  onTake: (choice: Choice) => void;
  onClose: () => void;
}) {
  const balls = COST_BALLS.filter((ball) => pile.balls[ball] > 0);
  const [skipped, setSkipped] = useState<ReadonlySet<CostBall | number>>(new Set());
  const toggle = (id: CostBall | number) =>
    setSkipped((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const choice = {
    balls: balls.filter((ball) => !skipped.has(ball)),
    cards: pile.cards.map((_, i) => i).filter((i) => !skipped.has(i)),
  };
  const nothing = choice.balls.length + choice.cards.length === 0;
  const row = (id: CostBall | number, content: React.ReactNode) => (
    <li key={id}>
      <label>
        {taker && <input type="checkbox" checked={!skipped.has(id)} onChange={() => toggle(id)} />}
        {content}
      </label>
    </li>
  );

  return (
    <div className="duel loot-box" role="dialog" aria-label="Botín">
      <h2>Botín {pile.letter}</h2>
      {taker && <p>Saquea {taker}</p>}
      <ul>
        {balls.map((ball) =>
          row(
            ball,
            <>
              {pile.balls[ball]} <BallIcon id={ball} />
            </>,
          ),
        )}
        {pile.cards.map((card, i) => row(i, `${KIND[card.kind]}: ${card.name}`))}
      </ul>
      <div className="duel-actions">
        {taker && (
          <button type="button" disabled={nothing} onClick={() => onTake(choice)} autoFocus>
            {skipped.size ? 'Saquear lo marcado' : 'Saquear todo'}
          </button>
        )}
        <button type="button" className="secondary" onClick={onClose}>
          {taker ? 'Dejar' : 'Cerrar'}
        </button>
      </div>
    </div>
  );
}
