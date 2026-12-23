// Componente raiz e roteador client-side do Finflow baseado no hash da URL

import React, { useState, useEffect, useLayoutEffect } from 'react';
import { flushSync } from 'react-dom';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { AuthorLinks } from './components/brand/Brand';

import { LandingPage } from './pages/LandingPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { RecoverPage } from './pages/RecoverPage';
import { SignUpPage } from './pages/SignUpPage';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { ReportsPage } from './pages/ReportsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { SettingsPage } from './pages/SettingsPage';

import { SessionGate } from './components/layout/SessionGate';
import { SkipLink } from './components/layout/SkipLink';
import { focusContent } from './utils/focus';

// Normaliza o hash da URL para identificar a tela atual
function getNormalizedHash(): string {
  const hash = window.location.hash || '#/';
  if (hash === '#sobre' || hash.startsWith('#/sobre')) {
    return '#/sobre';
  }
  if (hash.startsWith('#recursos')) {
    return '#/';
  }
  return hash.split('?')[0];
}

// Titulos usados na aba do navegador
const PAGE_TITLES: Record<string, string> = {
  '#/sobre': 'Sobre',
  '#/login': 'Entrar',
  '#/criar-conta': 'Criar conta',
  '#/recuperar-senha': 'Criar uma senha nova',
  '#/dashboard': 'Visão geral',
  '#/transacoes': 'Transações',
  '#/orcamentos': 'Orçamentos e metas',
  '#/relatorios': 'Relatórios',
  '#/categorias': 'Categorias',
  '#/configuracoes': 'Configurações'
};

// Leva ate a secao Recursos quando o endereco pede; nos outros casos a tela nova comeca do topo
function positionPage(): HTMLElement | null {
  const target = window.location.hash === '#recursos' ? document.getElementById('recursos') : null;
  if (target) target.scrollIntoView();
  else window.scrollTo({ top: 0, behavior: 'instant' });
  return target;
}

// Guarda a rolagem no historico e devolve ao recarregar. A restauracao automatica do Chrome usa um elemento
// visivel como referencia e erra o ponto quando ele esta preso na tela, como nas cenas da pagina inicial
function keepScrollOnReload(): () => void {
  const saved = window.history.state?.scrollY;
  window.history.scrollRestoration = 'manual';
  if (typeof saved === 'number') window.scrollTo({ top: saved, behavior: 'instant' });

  // Grava so quando a rolagem para: na saida da pagina o navegador ja nao aceita a alteracao
  let timer = 0;
  const save = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
    }, 120);
  };
  window.addEventListener('scroll', save, { passive: true });
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('scroll', save);
  };
}

// Componente principal que coordena o roteamento e a alternancia de telas
export const App: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<string>(getNormalizedHash);

  useLayoutEffect(keepScrollOnReload, []);

  useEffect(() => {
    if (window.location.hash === '#recursos' && !window.history.state?.scrollY) positionPage();
  }, []);

  // Escuta alteracoes na rota hash. A tela troca antes de posicionar a rolagem
  useEffect(() => {
    const handleHashChange = () => {
      flushSync(() => setCurrentRoute(getNormalizedHash()));
      focusContent(positionPage() ?? undefined);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const title = PAGE_TITLES[currentRoute];
    document.title = title ? `${title} — Finflow` : 'Finflow — Seu controle financeiro';
  }, [currentRoute]);

  // Telas publicas isoladas que nao utilizam a barra lateral nem a estrutura interna do aplicativo
  if (currentRoute === '#/' || currentRoute === '') {
    return <LandingPage />;
  }
  if (currentRoute === '#/sobre') {
    return <AboutPage />;
  }
  if (currentRoute === '#/login') {
    return <LoginPage />;
  }
  if (currentRoute === '#/criar-conta') {
    return <SignUpPage />;
  }
  if (currentRoute === '#/recuperar-senha') {
    return <RecoverPage />;
  }

  // Telas internas operacionais renderizadas dentro da casca da aplicacao (App Shell)
  const renderSubpage = () => {
    switch (currentRoute) {
      case '#/dashboard':
        return <DashboardPage />;
      case '#/transacoes':
        return <TransactionsPage />;
      case '#/orcamentos':
        return <BudgetsPage />;
      case '#/relatorios':
        return <ReportsPage />;
      case '#/categorias':
        return <CategoriesPage />;
      case '#/configuracoes':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <SessionGate>
      <div className="app-shell">
        <SkipLink />
        <Sidebar currentRoute={currentRoute} />

        <div className="app-main">
          <MobileNav currentRoute={currentRoute} />
          <main className="app-content" key={currentRoute}>
            {renderSubpage()}
          </main>
          <footer className="app-footer">
            <p>Finflow, por Breno dos Santos Santana. <a href="#/sobre" className="link">Sobre</a></p>
            <AuthorLinks />
          </footer>
        </div>
      </div>
    </SessionGate>
  );
};
