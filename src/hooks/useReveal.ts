// Marca com is-in os elementos [data-reveal] quando chegam a tela

import { RefObject, useEffect } from 'react';

// O que ja ficou acima da tela tambem conta como visto, para recarregar no meio da pagina sem buracos
export function useReveal(ref: RefObject<HTMLElement>): void {
  useEffect(() => {
    const items = ref.current?.querySelectorAll('[data-reveal]') ?? [];
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });

    items.forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);
}
