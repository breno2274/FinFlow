// Barra das paginas publicas: some ao descer, volta ao subir ou ao receber foco

import React, { useEffect, useState } from 'react';
import { Brand } from '../brand/Brand';
import { FullMenu } from '../layout/FullMenu';
import { getPublicLinks } from '../layout/navigation';
import { hasSavedSession } from '../../services/session';

export const PublicHeader: React.FC<{ currentRoute: string }> = ({ currentRoute }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const handleScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 4) return;
      setIsHidden(y > last && y > 140);
      last = y;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header className={`public-header ${isHidden ? 'is-hidden' : ''}`} onFocus={() => setIsHidden(false)}>
        <Brand />
        <div className="public-header-actions">
          {hasSavedSession()
            ? <a href="#/dashboard" className="btn btn-secondary btn-sm">Abrir minha conta</a>
            : <a href="#/login" className="btn btn-secondary btn-sm">Entrar</a>}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            aria-haspopup="dialog"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(true)}
          >
            Menu
          </button>
        </div>
      </header>

      <FullMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        links={getPublicLinks(hasSavedSession())}
        currentRoute={currentRoute}
        note="Criado por Breno dos Santos Santana."
      />
    </>
  );
};
