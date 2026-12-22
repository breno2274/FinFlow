// Menu lateral fixo para telas largas, com a tela atual destacada em menta

import React from 'react';
import { getPreferences } from '../../services/storage';
import { useFinflowData } from '../../hooks/useFinflowData';
import { Brand } from '../brand/Brand';
import { Icon } from '../common/Icon';
import { APP_LINKS } from './navigation';

export const Sidebar: React.FC<{ currentRoute: string }> = ({ currentRoute }) => {
  useFinflowData();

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
                <Icon name={link.icon} size={20} />
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-user">
        <strong>{getPreferences().userName || 'UserTest'}</strong>
        <span className="muted">Modo demonstração</span>
      </div>
    </aside>
  );
};
