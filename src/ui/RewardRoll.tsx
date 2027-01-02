import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { D4, secondFace, text } from './SpawnRoll';

const LAND = 900;
const NEXT = 2600;
const FACE_MS = 100;

/** El d4 de una carta de excavación, del color de quien excava. Corre solo y entrega el premio al caer. */
export function RewardRoll({
  value,
  deck,
  color,
  result,
  onDone,
}: {
  value: number;
  /** La cara muestra el dorso de un mazo en vez del número. */
  deck?: boolean;
  color: string;
  /** Lo que se consigue. */
  result: string;
  onDone: () => void;
}) {
  const [time, setTime] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now() - start;
      setTime(now);
      if (now >= NEXT) {
        window.clearInterval(timer);
        done.current();
      }
    }, FACE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const rolling = time < LAND && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const face = rolling ? (Math.floor(time / FACE_MS) % 4) + 1 : value;

  return (
    <div className="spawn-roll reward" role="status" style={{ '--player-die': color } as CSSProperties}>
      <h2>Excavación</h2>
      <D4 rolling={rolling}>{deck ? secondFace(4, face) : text(String(face))}</D4>
      <p>{time >= LAND ? result : ' '}</p>
    </div>
  );
}
