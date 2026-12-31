import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** `near` es el tamaño propio del tablero (el máximo); `far` lo hace entrar entero en el panel. */
export type ZoomLevel = 'near' | 'far';

const DURATION = 350;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Zoom de dos niveles sobre el `<svg>` que contiene la ventana: rueda, pellizco de trackpad o teclas + y -.
 * La escala es relativa a los atributos `width` y `height` del tablero, así que nunca pasa de 1.
 */
export function useBoardZoom(view: RefObject<HTMLDivElement | null>) {
  const [level, setLevel] = useState<ZoomLevel>('near');
  const current = useRef<ZoomLevel>('near');
  const scale = useRef(1);
  const frame = useRef(0);
  const go = useRef<(target: Element) => void>(() => {});
  /** Acerca el tablero y deja `target` en el centro del panel. */
  const goTo = useCallback((target: Element) => go.current(target), []);

  /** Escala de cada nivel. */
  const scaleOf = useCallback((el: HTMLDivElement, board: SVGSVGElement, target: ZoomLevel) => {
    if (target === 'near') return 1;
    return Math.min(1, el.clientWidth / board.width.baseVal.value, el.clientHeight / board.height.baseVal.value);
  }, []);

  useEffect(() => {
    const el = view.current!;
    const board = el.querySelector('svg')!;

    const apply = (k: number) => {
      scale.current = k;
      // El estilo pisa los atributos, que siguen guardando el tamaño máximo.
      board.style.width = `${board.width.baseVal.value * k}px`;
      board.style.height = `${board.height.baseVal.value * k}px`;
    };

    /** Cambia de nivel dejando quieto el punto del tablero que está en (`clientX`, `clientY`). */
    const zoomTo = (target: ZoomLevel, clientX?: number, clientY?: number, focus?: { fx: number; fy: number }) => {
      if (target === current.current) return;
      current.current = target;
      setLevel(target);
      cancelAnimationFrame(frame.current);

      const viewRect = el.getBoundingClientRect();
      const boardRect = board.getBoundingClientRect();
      const x = clientX ?? viewRect.left + el.clientWidth / 2;
      const y = clientY ?? viewRect.top + el.clientHeight / 2;
      const clamp = (n: number) => Math.min(1, Math.max(0, n));
      // Con `focus`, ese punto del tablero termina en (`x`, `y`) en vez de quedarse donde estaba.
      const fx = focus?.fx ?? clamp((x - boardRect.left) / boardRect.width);
      const fy = focus?.fy ?? clamp((y - boardRect.top) / boardRect.height);

      const from = scale.current;
      const to = scaleOf(el, board, target);
      const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURATION;
      const start = performance.now();

      const step = (now: number) => {
        const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
        apply(from + (to - from) * ease(t));
        el.scrollTo(
          fx * board.width.baseVal.value * scale.current - (x - viewRect.left),
          fy * board.height.baseVal.value * scale.current - (y - viewRect.top),
        );
        if (t < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    };

    go.current = (target) => {
      const whole = board.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      const fx = (box.left + box.width / 2 - whole.left) / whole.width;
      const fy = (box.top + box.height / 2 - whole.top) / whole.height;
      if (current.current === 'far') return zoomTo('near', undefined, undefined, { fx, fy });
      el.scrollTo({
        left: fx * board.width.baseVal.value - el.clientWidth / 2,
        top: fy * board.height.baseVal.value - el.clientHeight / 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    };

    const onWheel = (e: WheelEvent) => {
      // El desplazamiento horizontal sigue moviendo el mapa.
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // También frena el zoom del navegador (Ctrl + rueda) sobre el panel.
      e.preventDefault();
      if (e.deltaY) zoomTo(e.deltaY > 0 ? 'far' : 'near', e.clientX, e.clientY);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === '+' || e.key === '=') zoomTo('near');
      if (e.key === '-') zoomTo('far');
    };

    // Si cambia el tamaño del panel estando alejado, el tablero se vuelve a ajustar.
    const observer = new ResizeObserver(() => {
      if (current.current === 'far') apply(scaleOf(el, board, 'far'));
    });
    observer.observe(el);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(frame.current);
      observer.disconnect();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('keydown', onKey);
    };
  }, [view, scaleOf]);

  return { level, goTo };
}
