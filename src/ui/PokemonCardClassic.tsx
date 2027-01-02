import { COST_BALLS, type PokemonCard, type Stat } from '../domain/cards';
import { abilityClass, Art, DECK_COLOR, INK, icon, roundedPolygon, SILHOUETTE_HEIGHT, STATS, withStats } from './cardParts';
import { artBox } from './artFit';

const HEXAGON = roundedPolygon(
  [[250, 160], [384, 237], [384, 391], [250, 468], [116, 391], [116, 237]],
  30,
);

/** Ancho de cada casillero de coste: los tres existen siempre, con o sin valor. */
const SLOT = 74;
const COST_WIDTH = COST_BALLS.length * SLOT + 20;

/** Posición de cada atributo alrededor del hexágono. */
const POSITIONS: Record<Stat, { x: number; y: number }> = {
  atq: { x: 108, y: 176 },
  vit: { x: 392, y: 176 },
  defEsp: { x: 438, y: 296 },
  vel: { x: 392, y: 436 },
  def: { x: 108, y: 436 },
  atqEsp: { x: 62, y: 296 },
};

/** La diagramación inicial: capacidades arriba y coste abajo. */
export function PokemonCardClassic({ card }: { card: PokemonCard }) {
  const color = card.deck ? DECK_COLOR[card.deck] : INK;
  const badges: { path: string; label: string; value?: number }[] = [
    { path: card.movement ? icon('paws') : '', label: 'MOV', value: card.movement || undefined },
    { path: card.items === undefined ? '' : icon('backpack'), label: 'MOCH', value: card.items },
    { path: card.uses === undefined ? '' : icon('finger'), label: 'USO', value: card.uses },
    {
      path: card.reach ? icon(card.reach.kind === 'rango' ? 'target' : 'casting') : '',
      label: card.reach?.kind === 'magia' ? 'EFEC' : 'RNG',
      value: card.reach?.range,
    },
    { path: card.magic ? icon('magic') : '', label: 'MAG' },
    { path: card.dig === undefined ? '' : icon('pickaxe'), label: 'EXC', value: card.dig },
  ];

  return (
    <svg className="pokemon-card classic" viewBox="0 0 500 700" role="img" aria-label={`Carta de ${card.name}`}>
      <rect width="500" height="700" rx="28" fill={color} />
      <rect x="14" y="14" width="472" height="672" rx="18" fill="#fff" />
      <rect x="8" y="8" width="484" height="14" fill={color} />

      {badges.map((badge, i) => {
        const x = 18 + i * 67;
        return (
          <g key={i}>
            <path d={`M ${x} 14 h 62 v 70 q 0 10 -10 10 h -42 q -10 0 -10 -10 Z`} fill={color} />
            {badge.path && (
              <Art
                path={badge.path}
                fallback={badge.label}
                x={x + 7}
                y={badge.value === undefined ? 30 : 22}
                w={48}
                h={badge.value === undefined ? 52 : 44}
              />
            )}
            {badge.value !== undefined && (
              <text className="card-number" x={x + 58} y="87" textAnchor="end">
                {badge.value}
              </text>
            )}
          </g>
        );
      })}

      <path d={`M ${18 + badges.length * 67} 14 h 62 v 70 q 0 10 -10 10 h -42 q -10 0 -10 -10 Z`} fill={color} />
      <Art
        path={icon(`size-${card.size}`)}
        fallback={card.size.toUpperCase()}
        x={18 + badges.length * 67 + 3}
        y={86 - SILHOUETTE_HEIGHT[card.size]}
        w={56}
        h={SILHOUETTE_HEIGHT[card.size]}
        bottom
      />

      <text className="card-name" x="250" y="141" textAnchor="middle">
        {card.name}
      </text>

      <Art
        path={card.art ?? `sprites/cartas/${String(card.dex).padStart(4, '0')}.png`}
        fallback={card.name}
        {...(card.art ? { x: 156.2, y: 220.2, w: 187.6, h: 187.6 } : artBox(card.dex, 250, 314, 268))}
        color="#555"
        clip={HEXAGON}
      />
      {/* Después de la ilustración, para que no pise el borde. */}
      <path d={HEXAGON} fill="none" stroke={color} strokeWidth="5" />

      {STATS.map((stat) => (
        <g key={stat.id} className="card-stat" textAnchor="middle">
          <text x={POSITIONS[stat.id].x} y={POSITIONS[stat.id].y}>
            {card.stats[stat.id]}
          </text>
          {stat.label.map((word, i) => (
            <text key={word} x={POSITIONS[stat.id].x} y={POSITIONS[stat.id].y + 30 * (i + 1)} fill={stat.color}>
              {word}
            </text>
          ))}
        </g>
      ))}

      <rect x="48" y="490" width="404" height="120" rx="16" fill="#ededed" />
      <foreignObject x="56" y="494" width="388" height="112">
        <div className={abilityClass(card.ability)}>
          {card.ability ? (
            <>
              <p>
                <b>{card.ability.timing}:</b> {withStats(card.ability.text)}
              </p>
              {card.ability.effect && <p>{withStats(card.ability.effect)}</p>}
            </>
          ) : (
            <p>
              <i>- sin habilidad -</i>
            </p>
          )}
        </div>
      </foreignObject>

      {card.deck && (
        <>
          <path d="M 30 696 v -72 q 0 -10 10 -10 h 58 q 10 0 10 10 v 72 Z" fill={color} />
          <Art path={icon(`ball-${card.deck}`)} fallback={card.deck.charAt(0).toUpperCase()} x={42} y={626} w={54} h={54} />
        </>
      )}

      {!card.noCost && <g transform={`translate(${250 - COST_WIDTH / 2} 0)`}>
        <path d={`M 0 696 v -56 q 0 -10 10 -10 h ${COST_WIDTH - 20} q 10 0 10 10 v 56 Z`} fill={color} />
        {COST_BALLS.map((ball, i) =>
          card.cost[ball] ? (
            <g key={ball}>
              <text className="card-number" x={36 + i * SLOT} y="673" textAnchor="end">
                {card.cost[ball]}
              </text>
              <Art path={icon(`ball-${ball}`)} fallback={ball.charAt(0).toUpperCase()} x={40 + i * SLOT} y={638} w={40} h={40} />
            </g>
          ) : null,
        )}
      </g>}

      {card.keywords.map((word, i) => (
        <text key={word} className="card-keyword" x="472" y={678 - (card.keywords.length - 1 - i) * 19} textAnchor="end">
          {word}
        </text>
      ))}
    </svg>
  );
}
