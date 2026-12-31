/** Piedras sueltas, dibujo propio: blancas como el pico, en una caja de 24 × 24 centrada en el origen. */
const STONES = [
  'M-11-8 -5-11 0-7 -3-2 -9-3Z',
  'M3-10 10-10 11-4 6-2 2-5Z',
  'M-3 2 3 0 7 5 4 10 -3 9 -6 5Z',
  'M-10 2 -7 3 -7 7Z',
  'M8 3 11 5 9 8Z',
];

/** Sobre un escuadrón que está derrumbando: las rocas caen a saltos, sin ease. */
export function Rocks({ x, y }: { x: number; y: number }) {
  return (
    <g className="rocks" transform={`translate(${x} ${y - 17}) scale(0.77)`}>
      <g className="fall">
        {STONES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </g>
  );
}
