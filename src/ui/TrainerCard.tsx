import { trainerUnit, type TrainerId } from '../domain/characters';
import type { Unit } from '../domain/trainer';
import { useContext } from 'react';
import { CardDesignContext } from './Card';
import { Art, icon, INK, roundedPolygon, SILHOUETTE_HEIGHT, STATS, withStats } from './cardParts';

const HEXAGON = roundedPolygon(
  [[250, 160], [384, 237], [384, 391], [250, 468], [116, 391], [116, 237]],
  30,
);

/** Posición de cada atributo alrededor del hexágono. */
const POSITIONS = {
  atq: { x: 108, y: 176 },
  vit: { x: 392, y: 176 },
  defEsp: { x: 438, y: 296 },
  vel: { x: 392, y: 436 },
  def: { x: 108, y: 436 },
  atqEsp: { x: 62, y: 296 },
};

function Ability({ ability }: { ability: Unit['ability'] }) {
  if (!ability) {
    return (
      <p>
        <i>- sin habilidad -</i>
      </p>
    );
  }
  return (
    <>
      <p>
        <b>{ability.timing}:</b> {withStats(ability.text)}
      </p>
      {ability.effect && <p>{ability.effect}</p>}
    </>
  );
}

/** La diagramación inicial: capacidades arriba, atributos alrededor de la figura y la medalla abajo. */
function ClassicTrainerCard({ id }: { id: TrainerId }) {
  const unit = trainerUnit(id);
  const { ability } = unit;
  const badges = [
    { name: 'paws', label: 'MOV', value: unit.movement },
    { name: 'backpack', label: 'MOCH', value: unit.items },
    { name: 'finger', label: 'USO', value: unit.uses },
    { name: unit.reach ? 'casting' : '', label: 'RNG', value: unit.reach?.range },
    { name: 'magic', label: 'MAG' },
    { name: '', label: '' },
  ];

  return (
    <svg className="pokemon-card classic trainer-card" viewBox="0 0 500 700" role="img" aria-label={`Carta de ${unit.name}`}>
      <rect width="500" height="700" rx="28" fill={INK} />
      <rect x="14" y="14" width="472" height="672" rx="18" fill="#fff" />
      <rect x="8" y="8" width="484" height="14" fill={INK} />

      {[...badges, { name: `size-${unit.size}`, label: '' }].map((badge, i) => {
        const x = 18 + i * 67;
        const size = i === badges.length;
        const value = 'value' in badge ? badge.value : undefined;
        return (
          <g key={i}>
            <path d={`M ${x} 14 h 62 v 70 q 0 10 -10 10 h -42 q -10 0 -10 -10 Z`} fill={INK} />
            {badge.name && (
              <Art
                path={icon(badge.name)}
                fallback={badge.label}
                x={x + (size ? 3 : 7)}
                y={size ? 86 - SILHOUETTE_HEIGHT[unit.size] : value === undefined ? 30 : 22}
                w={size ? 56 : 48}
                h={size ? SILHOUETTE_HEIGHT[unit.size] : value === undefined ? 52 : 44}
                bottom={size}
              />
            )}
            {value !== undefined && (
              <text className="card-number" x={x + 58} y="87" textAnchor="end">
                {value}
              </text>
            )}
          </g>
        );
      })}

      <text className="card-name" x="250" y="141" textAnchor="middle">
        {unit.name}
      </text>
      <path d={HEXAGON} fill="none" stroke={INK} strokeWidth="5" />
      <Art path={`trainers/${id}.png`} fallback={unit.name} x={140} y={175} w={220} h={280} color="#555" />

      {STATS.map((stat) => (
        <g key={stat.id} className="card-stat" textAnchor="middle">
          <text x={POSITIONS[stat.id].x} y={POSITIONS[stat.id].y}>
            {unit.stats[stat.id]}
          </text>
          {stat.label.map((word, i) => (
            <text key={word} x={POSITIONS[stat.id].x} y={POSITIONS[stat.id].y + 30 * (i + 1)} fill={stat.color}>
              {word}
            </text>
          ))}
        </g>
      ))}

      <rect x="48" y="490" width="404" height="120" rx="16" fill="#ededed" />
      <foreignObject x="56" y="493" width="388" height="114">
        {/* Los textos largos van en letra más chica para entrar. */}
        <div className={ability && ability.text.length > 120 ? 'card-ability long' : 'card-ability'}>
          <Ability ability={ability} />
        </div>
      </foreignObject>

      <path d="M 30 696 v -72 q 0 -10 10 -10 h 58 q 10 0 10 10 v 72 Z" fill={INK} />
      <Art path={`badges/${id}.png`} fallback="★" x={42} y={624} w={54} h={58} />

      {unit.keywords.map((word, i) => (
        <text key={word} className="card-keyword" x="472" y={678 - (unit.keywords.length - 1 - i) * 19} textAnchor="end">
          {word}
        </text>
      ))}
    </svg>
  );
}

/** El hexágono de la diagramación nueva, más grande que en un Pokémon porque no hay coste. */
const WIDE_HEXAGON = roundedPolygon(
  [[250, 104], [372, 174], [372, 314], [250, 384], [128, 314], [128, 174]],
  28,
);

const WIDE_POSITIONS: typeof POSITIONS = {
  atq: { x: 96, y: 141 },
  vit: { x: 404, y: 141 },
  defEsp: { x: 434, y: 232 },
  vel: { x: 404, y: 340 },
  def: { x: 96, y: 340 },
  atqEsp: { x: 66, y: 232 },
};

/** La diagramación nueva, como la de los Pokémon pero sin coste. */
function NewTrainerCard({ id }: { id: TrainerId }) {
  const unit = trainerUnit(id);
  const { ability } = unit;
  const silhouette = SILHOUETTE_HEIGHT[unit.size] * 0.85;
  const capabilities = [
    { path: 'paws', label: 'MOV', has: true, value: unit.movement },
    { path: 'backpack', label: 'MOCH', has: true, value: unit.items },
    { path: 'finger', label: 'USO', has: true, value: unit.uses },
    { path: unit.reach ? 'casting' : 'target', label: 'RNG', has: unit.reach !== undefined, value: unit.reach?.range },
    { path: 'magic', label: 'MAG', has: true },
    { path: 'pickaxe', label: 'EXC', has: false },
  ];

  return (
    <svg className="pokemon-card trainer-card" viewBox="0 0 500 700" role="img" aria-label={`Carta de ${unit.name}`}>
      <rect width="500" height="700" rx="28" fill={INK} />
      {/* El blanco empieza bajo la cabecera, así sus cuatro esquinas son redondeadas. */}
      <rect x="14" y="88" width="472" height="598" rx="18" fill="#fff" />
      <text className="card-name" x="36" y="64">
        {unit.name}
      </text>
      <Art path={icon(`size-${unit.size}`)} fallback={unit.size.toUpperCase()} x={416} y={74 - silhouette} w={58} h={silhouette} bottom />

      <path d={WIDE_HEXAGON} fill="none" stroke={INK} strokeWidth="5" />
      <Art path={`trainers/${id}.png`} fallback={unit.name} x={140} y={129} w={220} h={232} color="#555" />

      {STATS.map((stat) => {
        const { x, y } = WIDE_POSITIONS[stat.id];
        return (
          <g key={stat.id} className="card-stat" textAnchor="middle">
            <text x={x} y={y}>
              {unit.stats[stat.id]}
            </text>
            {stat.label.map((word, i) => (
              <text key={word} x={x} y={y + 27 * (i + 1)} fill={stat.color}>
                {word}
              </text>
            ))}
          </g>
        );
      })}

      {capabilities.map((capability, i) => {
        const x = 29 + i * 74;
        const { value } = capability;
        return (
          <g key={capability.label}>
            <rect x={x} y="398" width="70" height="66" rx="10" fill={capability.has ? INK : '#e6e6e6'} />
            <Art
              path={icon(capability.path)}
              fallback={capability.has ? capability.label : ''}
              x={value === undefined ? x + 13 : x + 6}
              y={value === undefined ? 409 : 403}
              w={44}
              h={44}
            />
            {value !== undefined && (
              <text className="card-number" x={x + 66} y="459" textAnchor="end">
                {value}
              </text>
            )}
          </g>
        );
      })}

      <rect x="30" y="478" width="440" height="128" rx="16" fill="#ededed" />
      <foreignObject x="38" y="482" width="424" height="120">
        <div className={ability && ability.text.length > 120 ? 'card-ability long' : 'card-ability'}>
          <Ability ability={ability} />
        </div>
      </foreignObject>

      <path d="M 30 696 v -72 q 0 -10 10 -10 h 58 q 10 0 10 10 v 72 Z" fill={INK} />
      <Art path={`badges/${id}.png`} fallback="★" x={42} y={624} w={54} h={58} />
      <text className="card-keyword" x="470" y="656" textAnchor="end">
        {unit.keywords.join(' · ')}
      </text>
    </svg>
  );
}

/** La carta de un personaje, en la diagramación elegida para todas las cartas. */
export function TrainerCard({ id }: { id: TrainerId }) {
  return useContext(CardDesignContext) === 'inicial' ? <ClassicTrainerCard id={id} /> : <NewTrainerCard id={id} />;
}
