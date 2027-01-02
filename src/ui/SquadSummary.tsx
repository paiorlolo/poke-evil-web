import { useLayoutEffect, useRef, useState, type HTMLAttributes } from 'react';
import type { Unit } from '../domain/trainer';
import { combine } from '../domain/combine';
import { Art, DECK_COLOR, icon, INK, STATS, withStats } from './cardParts';
import { useSize } from './useSize';

/** De a pares, como en la carta: a la izquierda ATQ, ATQ ESP y DEF; a la derecha VIT, DEF ESP y VEL. */
const CARD_ORDER = ['atq', 'vit', 'atqEsp', 'defEsp', 'def', 'vel'] as const;

/** Los retratos y las ilustraciones quedan fuera de git: solo se piden en desarrollo. */
const LOCAL_ART = import.meta.env.DEV;

/** La cara de una figura: el Pokémon se recorta de su ilustración; el personaje usa su retrato. */
function Face({ member }: { member: Unit }) {
  const path =
    member.art ??
    ('dex' in member
      ? `sprites/cartas/${String(member.dex).padStart(4, '0')}.png`
      : `avatars/${member.name.toLowerCase()}.png`);

  return (
    <span className={member.art ? 'face whole' : 'dex' in member ? 'face pokemon' : 'face'} aria-hidden="true">
      {LOCAL_ART && (
        <img src={`${import.meta.env.BASE_URL}${path}`} alt="" onError={(e) => e.currentTarget.remove()} />
      )}
    </span>
  );
}

/** Cada figura con su cara y su habilidad. `itemProps` le agrega a cada renglón lo que necesite quien la usa. */
export function Abilities({
  members,
  label,
  itemProps,
}: {
  members: readonly Unit[];
  label?: string;
  itemProps?: (member: Unit) => HTMLAttributes<HTMLLIElement>;
}) {
  return (
    <ul className="abilities" aria-label={label}>
      {/* El filo es del color del mazo; starters y personajes, que no tienen, van en negro como su carta. */}
      {members.map((member, i) => (
        <li key={i} style={{ borderColor: member.deck ? DECK_COLOR[member.deck] : INK }} {...itemProps?.(member)}>
          <Face member={member} />
          <div>
            <strong>{member.name}</strong>
            {member.ability ? (
              <>
                {' '}
                · {member.ability.timing}: {withStats(member.ability.text)}
                {member.ability.effect && <> {withStats(member.ability.effect)}</>}
              </>
            ) : (
              ' · Sin habilidad'
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** El escuadrón visto como un solo Pokémon. Si no entra, se achica entero: nunca hay scroll. */
export function SquadSummary({ members }: { members: readonly Unit[] }) {
  const squad = combine(members);
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const { width, height } = useSize(frame);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const needed = content.current!.offsetHeight;
    setScale(needed > height && needed > 0 ? height / needed : 1);
  }, [members, width, height]);

  const attributes = [
    { path: 'paws', label: 'Movimiento', has: squad.movement > 0, value: squad.movement || undefined },
    { path: 'backpack', label: 'Mochila', has: squad.items !== undefined, value: squad.items },
    { path: 'finger', label: 'Usos de ítems', has: squad.uses !== undefined, value: squad.uses },
    { path: 'target', label: 'Ataque a rango', has: squad.ranged !== undefined, value: squad.ranged },
    { path: 'casting', label: 'Magia a distancia', has: squad.casting !== undefined, value: squad.casting },
    { path: 'magic', label: 'Magia', has: squad.magic, value: undefined },
    { path: 'pickaxe', label: 'Excavación', has: squad.dig !== undefined, value: squad.dig },
  ];

  return (
    <section className="squad-summary" ref={frame} aria-label="Escuadrón combinado">
      <div ref={content} style={{ scale: String(scale) }}>
        <h3>Combinado</h3>
        <dl>
          {CARD_ORDER.map((id) => STATS.find((stat) => stat.id === id)!).map((stat) => (
            <div key={stat.id}>
              <dt style={{ color: stat.color }}>{stat.label.join(' ')}</dt>
              <dd>{squad.stats[stat.id]}</dd>
            </div>
          ))}
        </dl>
        <ul className="attributes">
          {attributes.map(({ path, label, has, value }) => (
            <li key={path} title={label} aria-label={`${label}: ${has ? (value ?? 'sí') : 'no'}`}>
              <svg viewBox="0 0 70 66">
                <rect width="70" height="66" rx="10" fill={has ? '#4d433b' : '#2a241f'} />
                <g opacity={has ? 1 : 0.25}>
                  <Art path={icon(path)} fallback={label.slice(0, 3)} x={value === undefined ? 13 : 6} y={value === undefined ? 11 : 5} w={44} h={44} />
                </g>
                {value !== undefined && (
                  <text className="card-number" x="66" y="61" textAnchor="end">
                    {value}
                  </text>
                )}
              </svg>
            </li>
          ))}
        </ul>
        <Abilities members={members} />
      </div>
    </section>
  );
}
