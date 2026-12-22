// Icones de traco fino que herdam a cor do texto ao redor

import React from 'react';

const PATHS = {
  painel: <path d="M3 21V9m6 12V3m6 18v-8m6 8V6" />,
  transacoes: <path d="M8 4v16m0 0-4-4m4 4 4-4M16 20V4m0 0-4 4m4-4 4 4" />,
  metas: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></>,
  relatorios: <path d="M12 3v18M12 6h8M12 12h5M12 18h7M12 9H6M12 15H4" />,
  categorias: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  ajustes: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /></>,
  mais: <path d="M4 7h16M4 12h16M4 17h16" />,
  busca: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  editar: <path d="m4 20 1-4L16 5l3 3L8 19l-4 1Zm10-13 3 3" />,
  excluir: <path d="m6 6 12 12M18 6 6 18" />
};

export type IconName = keyof typeof PATHS;

export const Icon: React.FC<{ name: IconName; size?: number }> = ({ name, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" aria-hidden="true">
    {PATHS[name]}
  </svg>
);
