import { useState } from 'react';
import { COST_BALLS, type CostBall } from '../domain/cards';
import type { Pile } from '../domain/loot';

/** Los iconos viven en `public/`, fuera de git: solo se piden en desarrollo. */
const LOCAL_ART = import.meta.env.DEV;
const COLORS = { pokeball: '#f08c34', superball: '#3a82c4', ultraball: '#ffd23c' };
const ICON = 15;
/** El rombo dentro de su imagen de 840px: dónde está su centro y cuánto mide. */
const FLAIR = { center: 635 / 840, width: 304 / 840, height: 184 / 840 };
/**
 * Ancho del rombo y altura de su centro: llenando el hexágono o, con un escuadrón encima, chico y abajo, como el
 * número de un portal.
 */
const MARK = { full: { width: 32, center: 0 }, under: { width: 18, center: 11 } };

/** Una clase de ball: su icono y, al lado, un círculo con la cantidad. Sin imagen, un punto de su color. */
function Stack({ x, y, ball, amount }: { x: number; y: number; ball: CostBall; amount: number }) {
  const [missing, setMissing] = useState(false);

  return (
    <g role="img" aria-label={`${amount} ${ball}`}>
      {!LOCAL_ART || missing ? (
        <circle cx={x - 6} cy={y} r={ICON / 2} fill={COLORS[ball]} />
      ) : (
        <image
          href={`${import.meta.env.BASE_URL}balls/${ball}.png`}
          x={x - 6 - ICON / 2}
          y={y - ICON / 2}
          width={ICON}
          height={ICON}
          onError={() => setMissing(true)}
        />
      )}
      <circle className="amount" cx={x + 7} cy={y} r={6} />
      <text x={x + 7} y={y}>
        {amount}
      </text>
    </g>
  );
}

/**
 * Un montón en el suelo: solo balls se ven como son; con cartas, la marca con su letra, que se puede tocar para
 * ver qué hay.
 */
export function Loot({
  x,
  y,
  covered,
  pile,
  onExamine,
}: {
  x: number;
  y: number;
  /** Hay un escuadrón encima. */
  covered: boolean;
  pile: Pile;
  onExamine: () => void;
}) {
  const [missing, setMissing] = useState(false);

  if (!pile.letter) {
    const balls = COST_BALLS.filter((ball) => pile.balls[ball] > 0);
    return (
      <g className="loot">
        {balls.map((ball, i) => (
          <Stack key={ball} x={x} y={y - 3 + (i - (balls.length - 1) / 2) * 11} ball={ball} amount={pile.balls[ball]} />
        ))}
      </g>
    );
  }

  const { width, center } = MARK[covered ? 'under' : 'full'];
  const side = width / FLAIR.width;
  const height = FLAIR.height * side;
  const at = y + center;
  const diamond = `${x},${at - height / 2} ${x + width / 2},${at} ${x},${at + height / 2} ${x - width / 2},${at}`;
  return (
    <g
      className="flair"
      role="button"
      tabIndex={0}
      aria-label={`Examinar el botín ${pile.letter}`}
      onClick={onExamine}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onExamine()}
    >
      <title>Botín {pile.letter}</title>
      {!LOCAL_ART || missing ? (
        <polygon points={diamond} fill="#222" />
      ) : (
        <image
          href={`${import.meta.env.BASE_URL}overlays/flair.png`}
          x={x - side / 2}
          y={at - FLAIR.center * side}
          width={side}
          height={side}
          pointerEvents="none"
          onError={() => setMissing(true)}
        />
      )}
      {/* La imagen tiene mucho margen: el clic lo recibe solo el rombo. */}
      <polygon className="hit" points={diamond} />
      <text x={x} y={at} dy="0.355em" style={{ fontSize: height * 0.65 }}>
        {pile.letter}
      </text>
    </g>
  );
}
