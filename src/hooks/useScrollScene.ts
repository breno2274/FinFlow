// Liga uma secao da pagina publica a posicao da rolagem, sem depender de recursos que so alguns navegadores tem

import { RefObject, useLayoutEffect, useRef } from 'react';

export type SceneDraw = (rect: DOMRect, viewport: number) => void;

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

// Quanto da secao fixa ja foi percorrido, de 0 a 1
export const pinnedProgress = (rect: DOMRect, viewport: number): number =>
  clamp01(-rect.top / Math.max(1, rect.height - viewport));

// A classe is-live libera a altura extra da cena; sem ela (movimento reduzido) a secao fica parada e completa
export function useScrollScene(ref: RefObject<HTMLElement>, draw: SceneDraw): void {
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    element.classList.add('is-live');
    let frame = 0;

    const run = () => {
      frame = 0;
      drawRef.current(element.getBoundingClientRect(), window.innerHeight);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };

    // Fora da tela a cena nao trabalha; ao entrar e ao sair desenha uma vez para nao parar no meio
    const observer = new IntersectionObserver(([entry]) => {
      window.removeEventListener('scroll', request);
      if (entry.isIntersecting) window.addEventListener('scroll', request, { passive: true });
      request();
    }, { rootMargin: '20%' });

    run();
    observer.observe(element);
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      element.classList.remove('is-live');
    };
  }, []);
}
