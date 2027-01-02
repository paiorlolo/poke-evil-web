import { useCallback, useState } from 'react';
import { App } from './App';
import { CardDesignContext, type CardDesign } from './Card';
import { Settings } from './Settings';
import { QUICK_MATCH, type Match } from '../domain/match';
import { MatchSetup } from './MatchSetup';
import { PlayersContext } from './players';

type Screen = 'menu' | 'setup' | 'game';

const STORAGE_KEY = 'poke-evil:card-design';

/** El diseño elegido se recuerda entre visitas, si el navegador deja. */
function storedDesign(): CardDesign {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'inicial' ? 'inicial' : 'nuevo';
  } catch {
    return 'nuevo';
  }
}

/** Menú de inicio y partida. */
export function Root() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [design, setDesign] = useState(storedDesign);
  const [match, setMatch] = useState<Match>(QUICK_MATCH);
  const start = (chosen: Match) => {
    setMatch(chosen);
    setScreen('game');
  };
  /** La configuración se abre desde la partida y va encima, para no perderla. */
  const [overGame, setOverGame] = useState(false);

  const chooseDesign = (chosen: CardDesign) => {
    setDesign(chosen);
    try {
      localStorage.setItem(STORAGE_KEY, chosen);
    } catch {
      // Sin almacenamiento vale solo para esta visita.
    }
  };
  const toMenu = useCallback(() => setScreen('menu'), []);
  const closeSettings = useCallback(() => setOverGame(false), []);
  const leaveGame = () => {
    setOverGame(false);
    toMenu();
  };

  return (
    <CardDesignContext.Provider value={design}>
      {screen === 'menu' && (
        <main className="screen">
          <h1>Poke Evil</h1>
          <button type="button" className="menu-button" onClick={() => start({ ...QUICK_MATCH, opening: true })}>
            Partida rápida
          </button>
          <button type="button" className="menu-button" onClick={() => setScreen('setup')}>
            Configurar partida
          </button>
          <button type="button" className="menu-button" onClick={() => start({ ...QUICK_MATCH, free: true })}>
            Partida sin restricciones
          </button>
        </main>
      )}
      {screen === 'setup' && <MatchSetup onStart={start} onBack={toMenu} />}
      {screen === 'game' && (
        <>
          <PlayersContext.Provider value={match.players}>
            <App timeAdvance={match.timeAdvance} free={match.free} opening={match.opening} />
          </PlayersContext.Provider>
          {/* Todavía sin contenido. */}
          <button type="button" className="gear help" aria-label="Hoja de Ayuda" title="Hoja de Ayuda">
            ?
          </button>
          <button type="button" className="gear" aria-label="Configuración" title="Configuración" onClick={() => setOverGame(true)}>
            ⚙︎
          </button>
          {overGame && (
            <Settings design={design} onDesign={chooseDesign} onBack={closeSettings} onLeave={leaveGame} />
          )}
        </>
      )}
    </CardDesignContext.Provider>
  );
}
