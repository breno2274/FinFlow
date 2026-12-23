// Mantem o teclado dentro de janelas e menus abertos e devolve o foco ao botao de origem.
// Se ele sumiu, como ao excluir a linha em que estava, o foco vai para o comeco do conteudo

import { RefObject, useEffect, useRef } from 'react';
import { focusContent } from '../utils/focus';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea';

// Enquanto ativo: trava a rolagem da pagina, prende o Tab e fecha com Escape
export function useDialogFocus(
  ref: RefObject<HTMLElement>,
  isActive: boolean,
  onClose: () => void,
  initialSelector?: string
): void {
  // As telas recriam onClose a cada render; a referencia evita refazer o efeito e roubar o foco de quem digita
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isActive) return;

    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const first = (initialSelector && box?.querySelector<HTMLElement>(initialSelector))
      || box?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    document.body.classList.add('is-locked');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !box) return;

      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const last = items[items.length - 1];
      const isOutside = !box.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === items[0] || isOutside)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && (document.activeElement === last || isOutside)) {
        e.preventDefault();
        items[0]?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('is-locked');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else focusContent();
    };
  }, [isActive]);
}
