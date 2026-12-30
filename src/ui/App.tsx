import { HomeBoard } from '../art/HomeBoard';

export function App() {
  return (
    <main className="home">
      <h1>Poke Evil</h1>
      <p className="tagline">
        Invocá criaturas, cavá túneles y sepultá el camino de tu rival.
      </p>
      <HomeBoard />
      <p className="hint">Tocá un hexágono para cavarlo o rellenarlo.</p>
      <p className="status">En construcción</p>
    </main>
  );
}
