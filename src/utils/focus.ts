// Leva o leitor de tela e o teclado para o comeco do conteudo, sem mexer na rolagem

export function focusContent(target: HTMLElement | null = document.querySelector('main')): void {
  if (!target) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
