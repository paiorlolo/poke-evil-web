import { HomeBoard } from '../art/HomeBoard';
import { Decks } from './Decks';
import { PlayersPanel } from './PlayersPanel';

export function App() {
  return (
    <main className="home">
      <h1 className="visually-hidden">Poke Evil</h1>
      <Decks />
      <PlayersPanel />
      <HomeBoard />
      <p className="hint">Tocá un hexágono para cavarlo o rellenarlo.</p>
      <p className="status">En construcción</p>
    </main>
  );
}
