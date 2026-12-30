import { HomeBoard } from '../art/HomeBoard';
import { PlayersPanel } from './PlayersPanel';

export function App() {
  return (
    <main className="home">
      <h1 className="visually-hidden">Poke Evil</h1>
      <PlayersPanel />
      <HomeBoard />
      <p className="hint">Tocá un hexágono para cavarlo o rellenarlo.</p>
      <p className="status">En construcción</p>
    </main>
  );
}
