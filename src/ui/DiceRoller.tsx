import { useCallback, useEffect, useRef, useState } from 'react';
import { DIE_SIDES, rollDie } from '../domain/dice';
import { D12 } from './Die';

/** Lo que dura el dado girando antes de quedar quieto. */
const ROLL_MS = 1200;
/** Cada cuánto cambia la cara mientras gira. */
const FACE_MS = 80;

/** Prueba de cómo se vería tirar un d12: no tiene efecto en la partida. */
export function DiceRoller({ color, onClose }: { color: string; onClose: () => void }) {
  const [face, setFace] = useState(DIE_SIDES);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<readonly number[]>([]);
  const timers = useRef<number[]>([]);

  const stop = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const roll = useCallback(() => {
    stop();
    const result = rollDie(DIE_SIDES);
    const land = () => {
      stop();
      setFace(result);
      setRolling(false);
      setHistory((past) => [result, ...past].slice(0, 8));
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return land();
    setRolling(true);
    // Las caras que pasan mientras gira son solo decorado: el resultado ya está tirado.
    for (let at = 0; at < ROLL_MS; at += FACE_MS) {
      timers.current.push(window.setTimeout(() => setFace(rollDie(DIE_SIDES)), at));
    }
    timers.current.push(window.setTimeout(land, ROLL_MS));
  }, [stop]);

  useEffect(() => {
    roll();
    return stop;
  }, [roll, stop]);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  return (
    <div className="dice-roller" role="dialog" aria-label="Dado de 12 caras" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={rolling ? 'die rolling' : 'die'}
          aria-label="Tirar el dado"
          disabled={rolling}
          onClick={roll}
        >
          <D12 face={face} color={color} />
        </button>
        <p aria-live="polite">{rolling ? 'Tirando…' : `Salió ${face}`}</p>
        {history.length > 1 && <small>Anteriores: {history.slice(rolling ? 0 : 1).join(' · ')}</small>}
        <div className="dice-actions">
          <button type="button" onClick={roll} disabled={rolling}>
            Tirar de nuevo
          </button>
          <button type="button" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
