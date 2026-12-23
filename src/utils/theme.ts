// Tema claro ou escuro. A escolha fica guardada por aparelho para a pagina nao piscar ao abrir

import { Theme } from '../types';

const KEY = 'finflow_theme';

export function applyTheme(theme: Theme): void {
  if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Sem armazenamento o tema vale so para esta visita
  }
}

export function getSavedTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
