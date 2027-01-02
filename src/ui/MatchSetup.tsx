import { useState } from 'react';
import { CHARACTERS, characterOf } from '../domain/characters';
import { QUICK_MATCH, type CollapseDeath, type Gigantamax, type Match, type TimeAdvance } from '../domain/match';
import {
  createPlayers,
  drawCharacters,
  MAX_PLAYERS,
  MIN_PLAYERS,
  PLAYER_COLORS,
  type PlayerColor,
  type SetupPick,
} from '../domain/players';
import { TrainerCard } from './TrainerCard';

/** Los retratos viven en `public/avatars/`, fuera de git: sin ellos va la inicial. */
const LOCAL_AVATARS = import.meta.env.DEV;

const COLOR_IDS = Object.keys(PLAYER_COLORS) as PlayerColor[];
const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

const DEFAULT_PICKS: readonly SetupPick[] = QUICK_MATCH.players.map(({ character, colorId }) => ({
  character,
  color: colorId,
}));

/** Elige `value` para el jugador `index`; si otro ya lo tenía, se lo intercambian. */
function swap<K extends keyof SetupPick>(picks: readonly SetupPick[], index: number, key: K, value: SetupPick[K]) {
  const previous = picks[index]![key];
  // «Al azar» lo pueden tener varios: no se le quita a nadie.
  return picks.map((pick, i) =>
    i === index ? { ...pick, [key]: value } : value !== 'azar' && pick[key] === value ? { ...pick, [key]: previous } : pick,
  );
}

function Options<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; name: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="option" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** Jugadores, personajes, colores y opciones de la partida. */
export function MatchSetup({ onStart, onBack }: { onStart: (match: Match) => void; onBack: () => void }) {
  // Se guardan siempre los cuatro: cambiar la cantidad no pierde lo elegido ni repite.
  const [picks, setPicks] = useState(DEFAULT_PICKS);
  const [count, setCount] = useState(MAX_PLAYERS);
  const [timeAdvance, setTimeAdvance] = useState<TimeAdvance>('invocacion');
  const [gigantamax, setGigantamax] = useState<Gigantamax>('aleatorio');
  const [collapseDeath, setCollapseDeath] = useState<CollapseDeath>(5);

  return (
    <main className="screen setup">
      <h2>Configurar partida</h2>
      <div className="options">
        <Options label="Jugadores" options={COUNTS.map((n) => ({ id: n, name: String(n) }))} value={count} onChange={setCount} />
        <Options<TimeAdvance>
          label="Avance del tiempo"
          options={[
            { id: 'invocacion', name: 'Cada invocación' },
            { id: 'turno', name: 'Máx. una por turno de jugador' },
          ]}
          value={timeAdvance}
          onChange={setTimeAdvance}
        />
        <Options<Gigantamax>
          label="Gigantamax"
          options={[
            { id: 'elegir', name: 'Elegir' },
            { id: 'aleatorio', name: 'Aleatorio' },
          ]}
          value={gigantamax}
          onChange={setGigantamax}
        />
        <Options<CollapseDeath>
          label="Muerte por colapso"
          options={[
            { id: 5, name: '5%' },
            { id: 25, name: '25%' },
          ]}
          value={collapseDeath}
          onChange={setCollapseDeath}
        />
      </div>

      <ul className="seats">
        {picks.slice(0, count).map((pick, i) => (
          <li key={i} style={{ borderColor: PLAYER_COLORS[pick.color] }}>
            <h3 style={{ color: PLAYER_COLORS[pick.color] }}>Jugador {i + 1}</h3>
            {pick.character === 'azar' ? (
              <div className="unknown-trainer" role="img" aria-label="Personaje al azar">
                ?
              </div>
            ) : (
              <TrainerCard key={pick.character} id={pick.character} />
            )}
            <div className="characters" role="group" aria-label={`Personaje del Jugador ${i + 1}`}>
              {CHARACTERS.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={pick.character === id}
                  onClick={() => setPicks(swap(picks, i, 'character', id))}
                >
                  {LOCAL_AVATARS ? <img src={`${import.meta.env.BASE_URL}avatars/${id}.png`} alt="" /> : characterOf(id).name[0]}
                </button>
              ))}
              <button
                type="button"
                className="random"
                title="Al azar"
                aria-label="Al azar"
                aria-pressed={pick.character === 'azar'}
                onClick={() => setPicks(swap(picks, i, 'character', 'azar'))}
              >
                ?
              </button>
            </div>
            <div className="colors" role="group" aria-label={`Color del Jugador ${i + 1}`}>
              {COLOR_IDS.map((color) => (
                <button
                  key={color}
                  type="button"
                  title={color}
                  aria-label={color}
                  aria-pressed={pick.color === color}
                  style={{ background: PLAYER_COLORS[color] }}
                  onClick={() => setPicks(swap(picks, i, 'color', color))}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>

      <div className="setup-actions">
        <button type="button" className="menu-button back" onClick={onBack}>
          Volver
        </button>
        <button
          type="button"
          className="menu-button back"
          onClick={() => onStart({ players: createPlayers(drawCharacters(picks.slice(0, count))), timeAdvance, gigantamax, collapseDeath, opening: true })}
          autoFocus
        >
          Comenzar
        </button>
      </div>
    </main>
  );
}
