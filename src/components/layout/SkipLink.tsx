// Atalho que so aparece para quem navega pelo teclado e evita passar pelo menu inteiro a cada tela

import React from 'react';
import { focusContent } from '../../utils/focus';

// O endereco depois do # escolhe a tela, entao o salto e feito aqui em vez de seguir o link
export const SkipLink: React.FC = () => (
  <a
    href="#conteudo"
    className="btn btn-primary skip-link"
    onClick={(e) => {
      e.preventDefault();
      focusContent();
      document.querySelector('main')?.scrollIntoView();
    }}
  >
    Ir para o conteúdo
  </a>
);
