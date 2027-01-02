import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useBoardZoom } from './useBoardZoom';

const DIRECTIONS = [
  { id: 'left', label: 'izquierda', x: -1, y: 0 },
  { id: 'right', label: 'derecha', x: 1, y: 0 },
  { id: 'up', label: 'arriba', x: 0, y: -1 },
  { id: 'down', label: 'abajo', x: 0, y: 1 },
] as const;

type Direction = (typeof DIRECTIONS)[number]['id'];

/** Ventana sobre un tablero más grande que el panel, con flechas hacia donde queda algo por ver. */
export function BoardViewport({
  children,
  notice,
  focus,
  reveal,
  follow,
}: {
  children: ReactNode;
  /** Cartel superpuesto al panel. */
  notice?: ReactNode;
  /** Al activarse, el panel se mueve hasta los hexágonos destino (`.target`) si alguno no se ve. */
  focus?: boolean;
  /** Hexágono marcado (`.spotlight`) que hay que traer a la vista si quedó fuera. */
  reveal?: string;
  /** Hexágono al que hay que ir, con zoom; cada objeto nuevo repite el viaje. */
  follow?: { spot: string } | null;
}) {
  const view = useRef<HTMLDivElement>(null);
  const { level: zoom, goTo } = useBoardZoom(view);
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

  useEffect(() => {
    if (!focus) return;
    const el = view.current!;
    const boxes = [...el.querySelectorAll('.target')].map((target) => target.getBoundingClientRect());
    if (boxes.length === 0) return;
    const frame = el.getBoundingClientRect();
    const left = Math.min(...boxes.map((box) => box.left));
    const right = Math.max(...boxes.map((box) => box.right));
    const top = Math.min(...boxes.map((box) => box.top));
    const bottom = Math.max(...boxes.map((box) => box.bottom));
    if (left >= frame.left && right <= frame.right && top >= frame.top && bottom <= frame.bottom) return;
    // Solo se mueve el panel: `scrollIntoView` también correría la página.
    el.scrollBy({
      left: (left + right - frame.left - frame.right) / 2,
      top: (top + bottom - frame.top - frame.bottom) / 2,
      behavior: 'smooth',
    });
  }, [focus]);

  useEffect(() => {
    if (!reveal) return;
    // Con una demora, para que pasar de largo por las pestañas no mueva el mapa.
    const timer = window.setTimeout(() => {
      const el = view.current!;
      const box = el.querySelector('.spotlight')?.getBoundingClientRect();
      if (!box) return;
      // El marcador animado va encima del hexágono y también tiene que verse.
      const top = Math.min(box.top, el.querySelector('.beacon .pin')?.getBoundingClientRect().top ?? box.top) - 8;
      const frame = el.getBoundingClientRect();
      if (box.left >= frame.left && box.right <= frame.right && top >= frame.top && box.bottom <= frame.bottom) return;
      el.scrollBy({
        left: (box.left + box.right - frame.left - frame.right) / 2,
        top: (top + box.bottom - frame.top - frame.bottom) / 2,
        behavior: 'smooth',
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [reveal]);

  useEffect(() => {
    const cell = follow && view.current!.querySelector(`[data-cell="${follow.spot}"], [data-portal="${follow.spot}"]`);
    if (cell) goTo(cell);
  }, [follow, goTo]);

  const move = (x: number, y: number) => {
    const el = view.current!;
    el.scrollBy({ left: x * el.clientWidth * 0.5, top: y * el.clientHeight * 0.5, behavior: 'smooth' });
  };

  /** Punto del que cuelga el arrastre en curso. */
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    // En pantallas táctiles el desplazamiento nativo ya arrastra.
    if (e.pointerType === 'touch' || e.button !== 0) return;
    if (!(e.target as Element).closest('[data-free]')) return;
    const el = e.currentTarget;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
    setDragging(true);
  };

  const moveDrag = (e: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    e.currentTarget.scrollTo(from.left - (e.clientX - from.x), from.top - (e.clientY - from.y));
  };

  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  return (
    <div className="board-panel">
      <div
        ref={view}
        className={`board-view ${zoom}${dragging ? ' dragging' : ''}`}
        tabIndex={0}
        aria-label="Tablero navegable"
        onScroll={update}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onLostPointerCapture={endDrag}
      >
        {children}
      </div>
      {notice}
      {DIRECTIONS.filter((d) => open[d.id]).map((d) => (
        <button
          key={d.id}
          type="button"
          className={`pan ${d.id}`}
          aria-label={`Mover hacia ${d.label}`}
          onClick={() => move(d.x, d.y)}
        >
          {/* Dibujo y no carácter: un glifo no queda centrado dentro del círculo. */}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8.5 5 L15.5 12 L8.5 19" />
          </svg>
        </button>
      ))}
    </div>
  );
}
