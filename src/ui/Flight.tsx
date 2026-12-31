import { useLayoutEffect, useRef, useState } from 'react';

/** Los sprites viven en `public/sprites/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_SPRITES = import.meta.env.DEV;

/** Lo que tarda en llegar; la pestaña empieza a crecer un poco antes (ver `.squad.filled`). */
const DURATION = 650;

export interface FlightPath {
  /** Distingue viajes iguales en curso a la vez. */
  id: number;
  /** Qué viaja: un Pokémon (su número) o la ball de un recurso ganado. */
  dex?: number;
  ball?: string;
  color: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/**
 * Viaje de un Pokémon recién invocado hasta la pestaña de su escuadrón, o de una ball ganada hasta los
 * recursos del jugador.
 */
export function Flight({ dex, ball, color, from, to, onDone }: FlightPath & { onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    const at = ({ x, y }: { x: number; y: number }, scale: number) =>
      `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
    const animation = ref.current!.animate([{ transform: at(from, 1) }, { transform: at(to, 0.3) }], {
      duration: DURATION,
      easing: 'cubic-bezier(0.45, 0, 0.25, 1)',
      fill: 'both',
    });
    animation.onfinish = () => done.current();
    return () => animation.cancel();
  }, [from, to]);

  return (
    <div ref={ref} className="flight" style={{ color }} aria-hidden="true">
      {LOCAL_SPRITES && !missing ? (
        <img
          src={`${import.meta.env.BASE_URL}${ball ? `balls/${ball}` : `sprites/arte/${String(dex).padStart(3, '0')}`}.png`}
          alt=""
          onError={() => setMissing(true)}
        />
      ) : (
        <span />
      )}
    </div>
  );
}
