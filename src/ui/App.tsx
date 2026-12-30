import { HomeBoard } from '../art/HomeBoard';
import { Decks } from './Decks';
import { BoardViewport } from './BoardViewport';
import { PlayersPanel } from './PlayersPanel';

export function App() {
  return (
    <main className="home">
      <h1 className="visually-hidden">Poke Evil</h1>
      <Decks />
      <PlayersPanel />
      <BoardViewport>
        <HomeBoard />
      </BoardViewport>
    </main>
  );
}
