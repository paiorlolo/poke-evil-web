import type { Stat } from '../domain/cards';
import { STAT_CYCLE, STAT_NAME, type Stats } from '../domain/combat';
import { Art, roundedPolygon, STATS } from './cardParts';

const CENTER = 250;
/** Del centro a cada vértice del hexágono; hasta donde llegan los gajos del menú; y dónde van los atributos. */
const HEX = 158;
const REACH = 250;
const LABEL = 196;

const point = (degrees: number, radius: number): [number, number] => {
  const angle = (degrees * Math.PI) / 180;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
};
/** Cada atributo mira a un lado del hexágono, como en las cartas: ATQ arriba a la izquierda y de ahí en ronda. */
const angleOf = (stat: Stat) => 240 + 60 * STAT_CYCLE.indexOf(stat);

const HEXAGON = roundedPolygon(
  [270, 330, 30, 90, 150, 210].map((degrees) => point(degrees, HEX)),
  24,
);

/** Un escuadrón dentro del hexágono: la ilustración de quien lo representa. */
export interface Representative {
  name: string;
  art: string;
}

export type Tone = 'strong' | 'soft' | 'out' | undefined;

/** Un lado del combate: sus figuras en el hexágono y alrededor sus atributos, que funcionan como menú radial. */
export function CombatHex({
  name,
  color,
  squads,
  stats,
  base,
  tone,
  selectable,
  onHover,
  onPick,
}: {
  name: string;
  color: string;
  /** Uno por cada escuadrón que pelea de este lado. */
  squads: readonly Representative[];
  /** Con lo que pelea, y lo que suman las figuras sin habilidades de por medio. */
  stats: Stats;
  base: Stats;
  tone: (stat: Stat) => Tone;
  /** Los que se pueden elegir desde este lado; ninguno si no le toca. */
  selectable: readonly Stat[];
  onHover: (stat: Stat | null) => void;
  onPick: (stat: Stat) => void;
}) {
  return (
    <svg className="combat-hex" viewBox="0 0 500 500" aria-label={`Atributos de ${name}`} onPointerLeave={() => onHover(null)}>
      {STATS.map((stat) => {
        const angle = angleOf(stat.id);
        const wedge = [point(angle - 30, REACH), point(angle + 30, REACH)];
        return (
          <path
            key={stat.id}
            className={`wedge ${tone(stat.id) ?? ''}`}
            d={`M${CENTER} ${CENTER}L${wedge[0]!.join(' ')}A${REACH} ${REACH} 0 0 1 ${wedge[1]!.join(' ')}Z`}
          />
        );
      })}
      <path className="hex-body" d={HEXAGON} stroke={color} />
      {squads.map((squad, i) => {
        // Uno solo llena el hexágono; con refuerzos se reparten de a dos por fila.
        const side = squads.length === 1 ? 240 : 130;
        const rows = Math.ceil(squads.length / 2);
        const row = Math.floor(i / 2);
        const inRow = Math.min(2, squads.length - row * 2);
        return (
          <Art
            key={i}
            path={squad.art}
            fallback={squad.name}
            x={CENTER + ((i % 2) - inRow / 2) * side}
            y={CENTER + (row - rows / 2) * side}
            w={side}
            h={side}
          />
        );
      })}
      {STATS.map((stat) => {
        const [x, y] = point(angleOf(stat.id), LABEL);
        return (
          <g key={stat.id} className={`hex-stat ${tone(stat.id) ?? ''}`}>
            {/* Verde si una habilidad lo subió, rojo si lo bajó; blanco si no lo tocó nadie. */}
            <text className={stats[stat.id] > base[stat.id] ? 'up' : stats[stat.id] < base[stat.id] ? 'down' : undefined} x={x} y={y - 2}>
              {stats[stat.id]}
            </text>
            <text className="hex-label" x={x} y={y + 24} fill={stat.color}>
              {STAT_NAME[stat.id]}
            </text>
          </g>
        );
      })}
      {/* Encima de todo: el gajo entero responde, aunque el puntero esté sobre una figura. */}
      {selectable.map((stat) => {
        const angle = angleOf(stat);
        const wedge = [point(angle - 30, REACH), point(angle + 30, REACH)];
        return (
          <path
            key={stat}
            className="wedge-hit"
            role="button"
            tabIndex={0}
            aria-label={`${STAT_NAME[stat]} ${stats[stat]}`}
            d={`M${CENTER} ${CENTER}L${wedge[0]!.join(' ')}A${REACH} ${REACH} 0 0 1 ${wedge[1]!.join(' ')}Z`}
            onPointerEnter={() => onHover(stat)}
            onFocus={() => onHover(stat)}
            onBlur={() => onHover(null)}
            onClick={() => onPick(stat)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(stat)}
          />
        );
      })}
    </svg>
  );
}
