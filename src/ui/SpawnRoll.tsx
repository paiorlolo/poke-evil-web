import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { COST_BALLS, type Deck } from '../domain/cards';
import { SPAWN_DECKS, type SpawnRoll as Roll } from '../domain/spawn';
import { Art, DECK_COLOR, icon, roundedPolygon } from './cardParts';

const BALL_NAME: Record<Deck, string> = { pokeball: 'Pokeball', superball: 'Superball', ultraball: 'Ultraball', masterball: 'Masterball' };

/** Momentos de la tirada de un portal, en ms desde que el mapa empieza a moverse hacia él. */
const FIRST_ROLL = 600;
const FIRST_LAND = 1400;
const SECOND_ROLL = 1800;
const SECOND_LAND = 2600;
const NEXT = 4000;
const FACE_MS = 100;

const TRIANGLE = roundedPolygon([[50, 4], [97, 88], [3, 88]], 9);

/** Un d4 visto de frente: en la cara, lo que representa el resultado. */
export function D4({ rolling, children }: { rolling: boolean; children: ReactNode }) {
  return (
    <span className={rolling ? 'die d4 rolling' : 'die d4'}>
      <svg viewBox="0 0 100 92" aria-hidden="true">
        <path className="d4-body" d={TRIANGLE} />
        <path className="d4-edges" d="M50 4V26M97 88L80 78M3 88L20 78" />
        {children}
      </svg>
    </span>
  );
}

export const text = (value: string) => (
  <text className="d4-text" x="50" y="63">
    {value}
  </text>
);

/** La cara del primer dado: una ball o, con un 4, una carta. */
export function kindFace(kind: number) {
  const ball = COST_BALLS[kind - 1];
  if (ball) return <Art path={icon(`ball-${ball}`)} fallback={BALL_NAME[ball]} x={31} y={44} w={38} h={38} color="#1d1713" />;
  return (
    <>
      <rect className="d4-card" x="37" y="42" width="26" height="38" rx="4" />
      {text('?')}
    </>
  );
}

/** La cara del segundo: cuántas balls o, si salió carta, el dorso de su mazo. */
export function secondFace(kind: number, second: number) {
  if (COST_BALLS[kind - 1]) return text(String(second));
  const deck = SPAWN_DECKS[second - 1]!;
  return (
    <>
      <rect x="37" y="40" width="26" height="44" rx="3" fill={DECK_COLOR[deck]} />
      <Art path={`cards/${deck}.png`} fallback="" x={37} y={40} w={26} h={44} />
    </>
  );
}

/** La tirada de aparición de un portal, que corre sola. */
export function SpawnRoll({
  roll,
  place,
  card,
  color,
  onLand,
  onNext,
}: {
  roll: Roll;
  /** Qué portal es. */
  place: string;
  /** La carta que salió, si salió una. */
  card?: string;
  /** Quién tira, cuando no es la de un portal al empezar. */
  color?: string;
  /** Ya se ve el resultado: lo que apareció se pone en el mapa. */
  onLand: () => void;
  onNext: () => void;
}) {
  const [time, setTime] = useState(0);
  const done = useRef({ onLand, onNext });
  done.current = { onLand, onNext };

  useEffect(() => {
    const start = performance.now();
    let landed = false;
    const timer = window.setInterval(() => {
      const now = performance.now() - start;
      setTime(now);
      if (!landed && now >= SECOND_LAND) {
        landed = true;
        done.current.onLand();
      }
      if (now >= NEXT) {
        window.clearInterval(timer);
        done.current.onNext();
      }
    }, FACE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tumbling = (from: number, to: number) => !still && time >= from && time < to;
  const first = tumbling(FIRST_ROLL, FIRST_LAND);
  const second = tumbling(SECOND_ROLL, SECOND_LAND);
  const face = (Math.floor(time / FACE_MS) % 4) + 1;
  const ball = COST_BALLS[roll.kind - 1];
  const deck = SPAWN_DECKS[roll.second - 1]!;

  return (
    <div className={color ? 'spawn-roll reward' : 'spawn-roll'} role="status" style={{ '--player-die': color } as CSSProperties}>
      <h2>Aparición · {place}</h2>
      <div>
        <figure>
          <D4 rolling={first}>{first ? kindFace(face) : time >= FIRST_LAND ? kindFace(roll.kind) : text('')}</D4>
          <figcaption>{time >= FIRST_LAND ? (ball ? BALL_NAME[ball] : 'Carta') : 'Qué aparece'}</figcaption>
        </figure>
        <figure>
          <D4 rolling={second}>
            {second ? secondFace(roll.kind, face) : time >= SECOND_LAND ? secondFace(roll.kind, roll.second) : text('')}
          </D4>
          <figcaption>{time >= SECOND_LAND ? (ball ? `${roll.second}` : `Mazo ${BALL_NAME[deck]}`) : time >= FIRST_LAND ? (ball ? 'Cuántas' : 'De qué mazo') : ' '}</figcaption>
        </figure>
      </div>
      <p>{time >= SECOND_LAND ? (ball ? `${roll.second === 1 ? 'Aparece' : 'Aparecen'} ${roll.second} ${BALL_NAME[ball]}` : card ? `Aparece ${card}` : 'El mazo está vacío') : ' '}</p>
    </div>
  );
}
