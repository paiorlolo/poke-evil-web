import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const DIRECTIONS = [
  { id: 'left', label: 'izquierda', arrow: '‹', x: -1, y: 0 },
  { id: 'right', label: 'derecha', arrow: '›', x: 1, y: 0 },
  { id: 'up', label: 'arriba', arrow: '‹', x: 0, y: -1 },
  { id: 'down', label: 'abajo', arrow: '›', x: 0, y: 1 },
] as const;

type Direction = (typeof DIRECTIONS)[number]['id'];

/** Ventana sobre un tablero más grande que el panel, con flechas hacia donde queda algo por ver. */
export function BoardViewport({ children }: { children: ReactNode }) {
  const view = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Record<Direction, boolean>>({ left: false, right: false, up: false, down: false });

  const update = useCallback(() => {
    const el = view.current;
    if (!el) return;
    // Margen de 1px: con zoom del navegador las posiciones no son enteras.
    setOpen({
      left: el.scrollLeft > 1,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 1,
      up: el.scrollTop > 1,
      down: el.scrollTop < el.scrollHeight - el.clientHeight - 1,
    });
  }, []);

  useLayoutEffect(() => {
    const el = view.current!;
    // Arranca centrado en el medio del tablero.
    el.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 2);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [update]);

  const move = (x: number, y: number) => {
    const el = view.current!;
    el.scrollBy({ left: x * el.clientWidth * 0.5, top: y * el.clientHeight * 0.5, behavior: 'smooth' });
  };

  return (
    <div className="board-panel">
      <div ref={view} className="board-view" tabIndex={0} aria-label="Tablero navegable" onScroll={update}>
        {children}
      </div>
      {DIRECTIONS.filter((d) => open[d.id]).map((d) => (
        <button
          key={d.id}
          type="button"
          className={`pan ${d.id}`}
          aria-label={`Mover hacia ${d.label}`}
          onClick={() => move(d.x, d.y)}
        >
          <span>{d.arrow}</span>
        </button>
      ))}
    </div>
  );
}
