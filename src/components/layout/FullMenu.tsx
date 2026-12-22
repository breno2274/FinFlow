// Menu de tela cheia com os itens alternando de lado na regua

import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '../../hooks/useDialogFocus';

interface FullMenuProps {
  isOpen: boolean;
  onClose: () => void;
  links: Array<{ label: string; route: string }>;
  currentRoute: string;
  note: string;
}

export const FullMenu: React.FC<FullMenuProps> = ({ isOpen, onClose, links, currentRoute, note }) => {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, isOpen, onClose);

  if (!isOpen) return null;

  return createPortal(
    <div className="full-menu" role="dialog" aria-modal="true" aria-label="Menu" ref={ref}>
      <div className="full-menu-top">
        <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>Fechar</button>
      </div>
      <nav className="full-menu-list" aria-label="Menu">
        <ul style={{ display: 'contents' }}>
          {links.map(link => (
            <li key={link.route}>
              <a
                href={link.route}
                className={`full-menu-link ${currentRoute === link.route ? 'active' : ''}`}
                aria-current={currentRoute === link.route ? 'page' : undefined}
                onClick={onClose}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <p className="full-menu-foot">{note}</p>
    </div>,
    document.body
  );
};
