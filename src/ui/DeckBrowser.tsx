import { useEffect, useState, type Dispatch } from 'react';
import { corners, Egg, SIZE, TILE_SIDE, ZOOM } from '../art/HomeBoard';
import { outlineId } from '../art/Outlines';
import { Token } from '../art/Token';
import { Trainer } from '../art/Trainer';
import type { Deck, PokemonCard } from '../domain/cards';
import { CHARACTERS, ROCKET, trainerUnit, type TrainerId } from '../domain/characters';
import { eggCard } from '../domain/egg';
import { EVENT_TEXTS, UNOWNS, type EventCard } from '../domain/events';
import { EXCAVATION_EVENTS } from '../domain/excavationDeck';
import { GUARDIANS } from '../domain/guardians';
import { neighbors, toPixel } from '../domain/hex';
import type { Owner, PlayerId } from '../domain/players';
import { STARTERS } from '../domain/starters';
import { TEST_CARDS } from '../domain/testCards';
import { Card } from './Card';
import { EventCardView } from './EventCardView';
import { usePlayers } from './players';
import { TrainerCard } from './TrainerCard';

/** Lo que se puede mirar: una carta y, si se invoca, lo que se ve de ella en el mapa. */
type Entry =
  | { kind: 'pokemon'; id: string; card: PokemonCard }
  | { kind: 'entrenador'; id: TrainerId }
  | { kind: 'huevo'; id: string }
  | { kind: 'evento'; id: string; card: EventCard };

const pokemon = (cards: readonly PokemonCard[]): Entry[] =>
  cards.map((card, i) => ({ kind: 'pokemon', id: `${card.name}-${i}`, card }));

const DECKS: readonly Deck[] = ['pokeball', 'superball', 'ultraball', 'masterball'];

const TABS: readonly { name: string; entries: readonly Entry[] }[] = [
  ...DECKS.map((deck) => ({
    name: deck[0]!.toUpperCase() + deck.slice(1),
    entries: pokemon(TEST_CARDS[deck]),
  })),
  { name: 'Starters', entries: [...pokemon(STARTERS), { kind: 'huevo', id: 'huevo' }] },
  {
    name: 'Personajes',
    entries: [...CHARACTERS.map((character) => character.id), ...ROCKET].map((id) => ({ kind: 'entrenador', id })),
  },
  { name: 'Guardianes', entries: pokemon(GUARDIANS) },
  {
    // Los eventos se arman al empezar cada partida: acá va uno por texto, los de los mazos y los de excavación.
    name: 'Eventos',
    entries: [
      ...EVENT_TEXTS.map((text) => ({ text, deck: 'pokeball' as const, name: 'Evento de mazo' })),
      ...EXCAVATION_EVENTS.map((text) => ({ text, deck: 'excavacion' as const, name: 'Evento de excavación' })),
    ].map(({ text, deck, name }, i): Entry => ({
      kind: 'evento',
      id: `evento-${i}`,
      card: { kind: 'evento', name: `${name} ${i + 1}`, deck, unown: UNOWNS[i]!, text },
    })),
  },
];

const nameOf = (entry: Entry) =>
  entry.kind === 'entrenador' ? trainerUnit(entry.id).name : entry.kind === 'huevo' ? 'Huevo Pokémon' : entry.card.name;

function CardOf({ entry }: { entry: Entry }) {
  const [first] = usePlayers();
  if (entry.kind === 'entrenador') return <TrainerCard id={entry.id} />;
  if (entry.kind === 'huevo') return <Card card={eggCard(first!.colorId)} />;
  if (entry.kind === 'evento') return <EventCardView card={entry.card} />;
  return <Card card={entry.card} />;
}

/** La ficha sobre un hexágono excavado y sus vecinos, al mismo tamaño que en el tablero. */
function OnMap({ entry, owner }: { entry: Exclude<Entry, { kind: 'evento' }>; owner: Owner }) {
  const players = usePlayers();
  const center = { q: 0, r: 0 };
  const side = Math.sqrt(3) * SIZE * 3;
  // Ni el huevo ni los personajes son neutrales.
  const player: PlayerId = owner === 'neutral' ? players[0]!.id : owner;

  return (
    <svg
      className="map-sample"
      viewBox={`${-side / 2} ${-side / 2} ${side} ${side}`}
      width={side * ZOOM}
      height={side * ZOOM}
      role="img"
      aria-label={`${nameOf(entry)} en el mapa`}
    >
      {[center, ...neighbors(center)].map((cell) => {
        const { x, y } = toPixel(cell, SIZE);
        return (
          <g key={`${cell.q},${cell.r}`}>
            <image
              href={`${import.meta.env.BASE_URL}tiles/path/0.png`}
              x={x - TILE_SIDE / 2}
              y={y - TILE_SIDE / 2}
              width={TILE_SIDE}
              height={TILE_SIDE}
            />
            <polygon className="map-sample-cell" points={corners(x, y)} />
          </g>
        );
      })}
      {entry.kind === 'pokemon' ? (
        <Token key={entry.card.dex} x={0} y={0} dex={entry.card.dex} owner={owner} art={entry.card.art} guardian={entry.card.guardian} />
      ) : entry.kind === 'entrenador' ? (
        <Trainer key={entry.id} id={entry.id} x={0} y={0} player={player} />
      ) : (
        <Egg
          label="Huevo Pokémon"
          color={players.find((other) => other.id === player)!.colorId}
          x={0}
          y={0}
          filter={`url(#${outlineId(player)})`}
        />
      )}
    </svg>
  );
}

/** Todas las cartas, por mazo. Solo en las partidas sin restricciones. */
export function DeckBrowser({ onClose }: { onClose: Dispatch<void> }) {
  const players = usePlayers();
  const [tab, setTab] = useState(0);
  const [chosen, setChosen] = useState(0);
  const [owner, setOwner] = useState<Owner>(players[0]!.id);
  const { entries } = TABS[tab]!;
  const entry = entries[chosen]!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const owners: { id: Owner; name: string; color: string }[] = [
    ...players,
    ...(entry.kind === 'pokemon' ? [{ id: 'neutral' as const, name: 'Neutral', color: '#fff' }] : []),
  ];

  return (
    <div className="deck-browser" role="dialog" aria-label="Explorador de mazos">
      <header>
        <nav aria-label="Mazos">
          {TABS.map(({ name, entries: cards }, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={i === tab}
              onClick={() => {
                setTab(i);
                setChosen(0);
              }}
            >
              {name} ({cards.length})
            </button>
          ))}
        </nav>
        <button type="button" onClick={() => onClose()} autoFocus>
          Cerrar
        </button>
      </header>
      <ul key={tab}>
        {entries.map((other, i) => (
          <li key={other.id}>
            <button type="button" aria-label={nameOf(other)} aria-pressed={i === chosen} onClick={() => setChosen(i)}>
              <CardOf entry={other} />
            </button>
          </li>
        ))}
      </ul>
      <aside>
        <div className="browser-card">
          <CardOf entry={entry} />
        </div>
        {entry.kind === 'evento' ? (
          <p>Los eventos no se invocan: no aparecen en el mapa.</p>
        ) : (
          <>
            <h2>En el mapa</h2>
            <OnMap entry={entry} owner={owners.some((other) => other.id === owner) ? owner : players[0]!.id} />
            <div className="browser-owners" role="group" aria-label="Color del dueño">
              {owners.map((other) => (
                <button
                  key={other.id}
                  type="button"
                  style={{ background: other.color }}
                  aria-label={other.name}
                  title={other.name}
                  aria-pressed={other.id === owner}
                  onClick={() => setOwner(other.id)}
                />
              ))}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
