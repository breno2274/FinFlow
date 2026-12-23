// Menu lateral fixo para telas largas, com os itens encostados na regua

import React from 'react';
import { getProfile } from '../../services/storage';
import { useSession } from '../../services/session';
import { useFinflowData } from '../../hooks/useFinflowData';
import { Brand } from '../brand/Brand';
import { APP_LINKS } from './navigation';

export const Sidebar: React.FC<{ currentRoute: string }> = ({ currentRoute }) => {
  useFinflowData();
  const { mode } = useSession();

  return (
    <aside className="app-sidebar">
      <Brand />

      <nav className="sidebar-nav" aria-label="Navegação principal">
        <ul>
          {APP_LINKS.map(link => (
            <li key={link.route}>
              <a
                href={link.route}
                className={`nav-link ${currentRoute === link.route ? 'active' : ''}`}
                aria-current={currentRoute === link.route ? 'page' : undefined}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-user">
        <strong>{getProfile().name}</strong>
        {mode === 'account' ? (
          <a href="#/configuracoes" className="link">Sua conta</a>
        ) : (
          <>
            <span className="muted">Modo demonstração</span>
            <a href="#/criar-conta" className="link">Criar conta</a>
          </>
        )}
      </div>
    </aside>
  );
};
