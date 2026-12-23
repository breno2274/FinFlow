// Barra superior e atalhos inferiores exibidos em telas estreitas

import React, { useState } from 'react';
import { Brand } from '../brand/Brand';
import { Icon, IconName } from '../common/Icon';
import { FullMenu } from './FullMenu';
import { APP_LINKS } from './navigation';
import { useSession } from '../../services/session';

const SHORTCUTS: Array<{ label: string; route: string; icon: IconName }> = [
  { label: 'Início', route: '#/dashboard', icon: 'painel' },
  { label: 'Transações', route: '#/transacoes', icon: 'transacoes' },
  { label: 'Metas', route: '#/orcamentos', icon: 'metas' },
  { label: 'Relatórios', route: '#/relatorios', icon: 'relatorios' }
];

// Os quatro destinos do dia a dia ficam ao alcance do polegar; o resto abre pelo botao Mais
export const MobileNav: React.FC<{ currentRoute: string }> = ({ currentRoute }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isDemo = useSession().mode === 'demo';
  const isShortcut = SHORTCUTS.some(item => item.route === currentRoute);

  return (
    <>
      <div className="app-topbar">
        <Brand />
      </div>

      <nav className="mobile-nav" aria-label="Atalhos">
        {SHORTCUTS.map(item => (
          <a
            key={item.route}
            href={item.route}
            className={`mobile-nav-item ${currentRoute === item.route ? 'active' : ''}`}
            aria-current={currentRoute === item.route ? 'page' : undefined}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
          </a>
        ))}
        <button
          type="button"
          className={`mobile-nav-item ${isShortcut ? '' : 'active'}`}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen(true)}
        >
          <Icon name="mais" size={20} />
          <span>Mais</span>
        </button>
      </nav>

      <FullMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        links={isDemo ? [...APP_LINKS, { label: 'Criar conta', route: '#/criar-conta' }] : APP_LINKS}
        currentRoute={currentRoute}
        note={isDemo ? 'Demonstração: os dados ficam só neste navegador.' : 'Seus dados estão guardados na sua conta.'}
      />
    </>
  );
};
