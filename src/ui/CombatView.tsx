import { useEffect, useRef, useState } from 'react';
import type { PokemonCard, Stat } from '../domain/cards';
import {
  STAT_CYCLE,
  STAT_NAME,
  bestFirst,
  bestSecond,
  matchWinner,
  playRound,
  sideStats,
  statNeighbors,
  type Round,
  type Side,
} from '../domain/combat';
import { DIE_SIDES, rollDie } from '../domain/dice';
import type { TrainerId } from '../domain/characters';
import type { Unit } from '../domain/trainer';
import { useCardPreview } from './CardPreview';
import { CombatHex, type Representative, type Tone } from './CombatHex';
import { D12 } from './Die';
import { Abilities } from './SquadSummary';
import { TrainerCard } from './TrainerCard';

/** Lo que duran los dados girando y cada cuánto cambian de cara. */
const ROLL_MS = 900;
const FACE_MS = 80;
const SIDES = ['ataque', 'defensa'] as const;
/** Cómo se presenta cada lado. */
const ROLE = { ataque: 'Atacante', defensa: 'Defensor' } as const;

export interface Fighter {
  /** «Jugador 1» o «Neutral». */
  name: string;
  color: string;
  neutral: boolean;
  /** Los escuadrones que pelean juntos, con sus figuras. */
  squads: readonly Representative[];
  units: readonly Unit[];
  /** Lo que las habilidades suman o restan a sus atributos. */
  modifiers?: Partial<Record<Stat, number>>;
}

export function CombatView({
  sides,
  chooser,
  consequences,
  onCancel,
  onDone,
}: {
  sides: Record<Side, Fighter>;
  /** Quién elige el primer atributo. */
  chooser: Side;
  /** Lo que pasa si gana ese lado. */
  consequences: (won: Side) => readonly string[];
  /** Solo antes de elegir, y si el combate no es obligatorio. */
  onCancel?: () => void;
  onDone: (won: Side) => void;
}) {
  const base = { ataque: sideStats(sides.ataque.units), defensa: sideStats(sides.defensa.units) };
  /** Con lo que pelea cada lado: la suma de sus figuras más lo que cambien las habilidades. */
  const fighting = (side: Side) =>
    Object.fromEntries(STAT_CYCLE.map((stat) => [stat, base[side][stat] + (sides[side].modifiers?.[stat] ?? 0)])) as Record<Stat, number>;
  const stats = { ataque: fighting('ataque'), defensa: fighting('defensa') };
  const { triggers, triggersFor, overlay } = useCardPreview();
  const other: Side = chooser === 'ataque' ? 'defensa' : 'ataque';
  const rival = (side: Side): Side => (side === 'ataque' ? 'defensa' : 'ataque');

  const [picked, setPicked] = useState<{ first?: Stat; second?: Stat }>({});
  /** Los neutrales eligen solos, lo que más les conviene. */
  const first = picked.first ?? (sides[chooser].neutral ? bestFirst(stats[chooser], stats[rival(chooser)]) : undefined);

  const [rounds, setRounds] = useState<readonly Round[]>([]);
  const [faces, setFaces] = useState<Record<Side, number> | null>(null);
  const [rolling, setRolling] = useState(false);
  const timers = useRef<number[]>([]);
  const stop = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => stop, []);

  const won = matchWinner(rounds);
  const decided = rounds.filter((round) => round.winner);
  const last = rounds.at(-1);
  /** El segundo atributo se elige recién con la primera ronda resuelta. */
  const second =
    picked.second ??
    (first && decided.length > 0 && sides[other].neutral ? bestSecond(first, stats[other], stats[rival(other)]) : undefined);
  const order = first ? [first, second, second && statNeighbors(first).find((stat) => stat !== second)] : null;
  const current = order?.[decided.length];

  const roll = () => {
    if (!current) return;
    const result = playRound(current, stats);
    const land = () => {
      stop();
      setFaces(result.dice);
      setRolling(false);
      setRounds((past) => [...past, result]);
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return land();
    setRolling(true);
    for (let at = 0; at < ROLL_MS; at += FACE_MS) {
      timers.current.push(window.setTimeout(() => setFaces({ ataque: rollDie(DIE_SIDES), defensa: rollDie(DIE_SIDES) }), at));
    }
    timers.current.push(window.setTimeout(land, ROLL_MS));
  };

  const choosing = !first ? chooser : !second && !rolling && decided.length > 0 && !won ? other : null;
  const options = !first ? STAT_CYCLE : statNeighbors(first);
  const [hover, setHover] = useState<Stat | null>(null);

  const pick = (stat: Stat) => {
    setHover(null);
    setPicked((now) => (first ? { ...now, second: stat } : { first: stat }));
  };

  /** Cómo se pinta cada atributo, igual en los dos hexágonos. */
  const tone = (stat: Stat): Tone => {
    if (!first) {
      if (!hover) return;
      return stat === hover ? 'strong' : statNeighbors(hover).includes(stat) ? 'soft' : undefined;
    }
    if (stat !== first && !statNeighbors(first).includes(stat)) return 'out';
    if (choosing) return stat === hover ? 'strong' : 'soft';
    return stat === current && !won ? 'strong' : 'soft';
  };

  return (
    <div className="duel" role="dialog" aria-label="Combate">
      <h2>Combate</h2>
      <div className="duel-sides">
        {SIDES.map((side) => (
          <section key={side}>
            <h3 style={{ color: sides[side].color }}>
              {sides[side].name} <small>({ROLE[side]})</small>
            </h3>
            <CombatHex
              name={sides[side].name}
              color={sides[side].color}
              squads={sides[side].squads}
              stats={stats[side]}
              base={base[side]}
              tone={tone}
              selectable={choosing === side ? options : []}
              onHover={setHover}
              onPick={pick}
            />
            <Abilities
              members={sides[side].units}
              label={`Figuras de ${sides[side].name}`}
              itemProps={(unit) =>
                'dex' in unit
                  ? triggers(unit as PokemonCard)
                  : triggersFor(unit.name, <TrainerCard id={unit.name.toLowerCase() as TrainerId} />)
              }
            />
            {order && (
              <div className="duel-die">
                <span className={rolling ? 'die rolling' : 'die'}>
                  <D12 face={faces?.[side] ?? '?'} color={sides[side].color} />
                </span>
                <p style={{ color: sides[side].color }}>
                  {!rolling && last ? `${stats[side][last.stat]} + ${last.dice[side]} = ${last.total[side]}` : ' '}
                </p>
              </div>
            )}
          </section>
        ))}
      </div>

      {order && (
        <ol className="duel-rounds">
          {order.map((stat, i) => {
            const winner = decided[i]?.winner;
            return (
              <li key={i} style={winner && { borderColor: sides[winner].color }}>
                {stat ? STAT_NAME[stat] : '?'}
                <small style={winner && { color: sides[winner].color }}>{winner ? sides[winner].name : won ? 'no se juega' : '—'}</small>
              </li>
            );
          })}
        </ol>
      )}

      {first && (
        <p className="duel-result" aria-live="polite">
          {rolling
            ? 'Tirando…'
            : won
              ? `Gana ${sides[won].name}`
              : !last
                ? `Primer atributo: ${STAT_NAME[first]}`
                : !last.winner
                  ? `Empate en ${STAT_NAME[last.stat]}: se repite`
                  : current
                    ? `${STAT_NAME[last.stat]} para ${sides[last.winner].name}. Sigue ${STAT_NAME[current]}`
                    : `${STAT_NAME[last.stat]} para ${sides[last.winner].name}`}
        </p>
      )}
      {won && !rolling && (
        <ul className="duel-consequences">
          {consequences(won).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {choosing && (
        <div className="duel-choice">
          <p>
            {sides[choosing].name}, elegí el {first ? 'segundo' : 'primer'} atributo en tu hexágono
          </p>
        </div>
      )}
      <div className="duel-actions">
        {!first && onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancelar
          </button>
        )}
        {won ? (
          <button type="button" disabled={rolling} onClick={() => onDone(won)} autoFocus>
            Continuar
          </button>
        ) : (
          first &&
          !choosing && (
            <button type="button" disabled={rolling} onClick={roll} autoFocus>
              Tirar dados
            </button>
          )
        )}
      </div>
      {overlay}
    </div>
  );
}
