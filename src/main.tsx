// Ponto de entrada da aplicacao carregando folhas de estilo e renderizando o React no DOM

import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { hasSavedSession } from './services/session';
import { applyTheme, getSavedTheme } from './utils/theme';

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
applyTheme(getSavedTheme());

// Quem abre o site ja conectado cai direto na conta. A pagina inicial continua no endereco #/
if (!window.location.hash && hasSavedSession()) window.history.replaceState(null, '', '#/dashboard');

// Monta a aplicacao no elemento raiz com checagem estrita de renderizacao
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

