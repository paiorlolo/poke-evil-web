import { COST_BALLS, type PokemonCard, type Stat } from '../domain/cards';
import { abilityClass, Art, DECK_COLOR, INK, icon, roundedPolygon, SILHOUETTE_HEIGHT, STATS, WIDE_HEXAGON, WIDE_POSITIONS, withStats } from './cardParts';
import { artBox } from './artFit';

const HEXAGON = roundedPolygon(
  [[250, 164], [348, 220], [348, 334], [250, 391], [152, 334], [152, 220]],
  24,
);

/** Un atributo por lado, en el mismo orden circular que el diseño actual. */
const POSITIONS: Record<Stat, { x: number; y: number }> = {
  atq: { x: 112, y: 185 },
  vit: { x: 388, y: 185 },
  defEsp: { x: 420, y: 259 },
  vel: { x: 388, y: 352 },
  def: { x: 112, y: 352 },
  atqEsp: { x: 80, y: 259 },
};

/** Composición de la carta de Pokémon según `md/CARDS.md`. */
export function PokemonCardView({ card }: { card: PokemonCard }) {
  const color = card.deck ? DECK_COLOR[card.deck] : INK;
  const art = card.guardian ? { x: 120, y: 150, w: 260, h: 260 } : { x: 170, y: 164, w: 160, h: 160 };
  const abilities: { path: string; label: string; has: boolean; value?: number }[] = [
    { path: 'paws', label: 'MOV', has: card.movement > 0, value: card.movement || undefined },
    { path: 'backpack', label: 'MOCH', has: card.items !== undefined, value: card.items },
    { path: 'finger', label: 'USO', has: card.uses !== undefined, value: card.uses },
    {
      path: card.reach?.kind === 'magia' ? 'casting' : 'target',
      label: 'RNG',
      has: card.reach !== undefined,
      value: card.reach?.range,
    },
    { path: 'magic', label: 'MAG', has: card.magic === true },
    { path: 'pickaxe', label: 'EXC', has: card.dig !== undefined, value: card.dig },
  ];
  const silhouette = SILHOUETTE_HEIGHT[card.size] * 0.85;
  // Sin coste, la diagramación de los personajes.
  const hexagon = card.noCost ? WIDE_HEXAGON : HEXAGON;
  const positions = card.noCost ? WIDE_POSITIONS : POSITIONS;

  return (
    <svg className="pokemon-card" viewBox="0 0 500 700" role="img" aria-label={`Carta de ${card.name}`}>
      <rect width="500" height="700" rx="28" fill={color} />
      {/* El blanco empieza bajo la cabecera, así sus cuatro esquinas son redondeadas. */}
      <rect x="14" y="88" width="472" height="598" rx="18" fill="#fff" />

      {/* Cabecera: nombre y tamaño. */}
      <text
        className="card-name"
        x="36"
        y="64"
        // Los nombres largos se comprimen para no pisar el ícono de tamaño.
        {...(card.name.length > 15 && { textLength: 366, lengthAdjust: 'spacingAndGlyphs' })}
      >
        {card.name}
      </text>
      <Art
        path={icon(`size-${card.size}`)}
        fallback={card.size.toUpperCase()}
        x={416}
        y={74 - silhouette}
        w={58}
        h={silhouette}
        bottom
      />

      {/* Coste: tres lugares fijos, dentro de su propia cápsula para separarlo del hexágono. */}
      {!card.noCost && <rect x="112" y="98" width="276" height="48" rx="24" fill="#ededed" />}
      {COST_BALLS.map((ball, i) =>
        card.cost[ball] ? (
          <g key={ball}>
            <text className="card-cost" x={158 + i * 88} y="135" textAnchor="end">
              {card.cost[ball]}
            </text>
            <Art
              path={icon(`ball-${ball}`)}
              fallback={ball.charAt(0).toUpperCase()}
              color="#111"
              x={162 + i * 88}
              y={102}
              w={40}
              h={40}
            />
          </g>
        ) : null,
      )}

      <Art
        path={card.art ?? `sprites/cartas/${String(card.dex).padStart(4, '0')}.png`}
        fallback={card.name}
        {...(card.art ? art : artBox(card.dex, 250, 277.5, 196))}
        color="#555"
        clip={hexagon}
      />
      {/* Después de la ilustración, para que no pise el borde. */}
      <path d={hexagon} fill="none" stroke={color} strokeWidth="5" />

      {STATS.map((stat) => {
        const { x, y } = positions[stat.id];
        return (
          <g key={stat.id} className="card-stat" textAnchor="middle">
            <text x={x} y={y}>
              {card.stats[stat.id]}
            </text>
            {stat.label.map((word, i) => (
              <text key={word} x={x} y={y + 27 * (i + 1)} fill={stat.color}>
                {word}
              </text>
            ))}
          </g>
        );
      })}

      {abilities.map((ability, i) => {
        const x = 29 + i * 74;
        return (
          <g key={ability.path}>
            <rect x={x} y="398" width="70" height="66" rx="10" fill={ability.has ? color : '#e6e6e6'} />
            <Art
              path={icon(ability.path)}
              fallback={ability.has ? ability.label : ''}
              x={ability.value === undefined ? x + 13 : x + 6}
              y={ability.value === undefined ? 409 : 403}
              w={44}
              h={44}
            />
            {ability.value !== undefined && (
              <text className="card-number" x={x + 66} y="459" textAnchor="end">
                {ability.value}
              </text>
            )}
          </g>
        );
      })}

      <rect x="30" y="478" width="440" height="128" rx="16" fill="#ededed" />
      <foreignObject x="38" y="482" width="424" height="120">
        <div className={card.guardian ? 'card-ability fit-3' : abilityClass(card.ability)}>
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
          <Art path={icon(`ball-${card.deck}`)} fallback={card.deck.charAt(0).toUpperCase()} x={45} y={626} w={48} h={48} />
        </>
      )}
      {card.guardian && (
        <>
          <path d="M 30 696 v -72 q 0 -10 10 -10 h 58 q 10 0 10 10 v 72 Z" fill={color} />
          <Art path={icon('dynamax')} fallback="G" x={45} y={626} w={48} h={48} />
        </>
      )}
      <text className="card-keyword" x="470" y="656" textAnchor="end">
        {card.keywords.join(' · ')}
      </text>
    </svg>
  );
}
