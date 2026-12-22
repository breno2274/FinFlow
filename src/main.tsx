// Ponto de entrada da aplicacao carregando folhas de estilo e renderizando o React no DOM

import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { getPreferences } from './services/storage';

// Importa todas as camadas do sistema de design na ordem em que se complementam
import './css/tokens.css';
import './css/reset.css';
import './css/base.css';
import './css/layout.css';
import './css/components.css';
import './css/pages.css';
import './css/public.css';
import './css/responsive.css';

// Aplica o tema salvo antes do primeiro desenho para o modo escuro nao piscar em branco
if (getPreferences().theme === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
}

// Monta a aplicacao no elemento raiz com checagem estrita de renderizacao
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

