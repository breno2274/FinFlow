// Rodape das paginas publicas com a marca crescendo ate ocupar a largura inteira

import React, { useRef } from 'react';
import { AuthorLinks } from '../brand/Brand';
import { getPublicLinks } from '../layout/navigation';
import { hasSavedSession } from '../../services/session';
import { clamp01, useScrollScene } from '../../hooks/useScrollScene';

export const PublicFooter: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const finRef = useRef<HTMLSpanElement>(null);
  const flowRef = useRef<HTMLSpanElement>(null);

  // As metades crescem a partir das bordas e se encontram quando a pagina termina
  useScrollScene(ref, (rect, viewport) => {
    const entered = clamp01((viewport - rect.top) / Math.max(1, rect.height));
    const scale = `scale(${0.3 + 0.7 * clamp01((entered - 0.35) / 0.63)})`;
    if (finRef.current) finRef.current.style.transform = scale;
    if (flowRef.current) flowRef.current.style.transform = scale;
  });

  return (
    <footer className="public-footer" ref={ref}>
      <div className="public-footer-top">
        <p>Finflow, controle financeiro pessoal.<br /><span className="muted">Criado por Breno dos Santos Santana.</span></p>
        <nav aria-label="Rodapé">
          <ul>
            {getPublicLinks(hasSavedSession()).map(link => (
              <li key={link.route}><a href={link.route} className="link">{link.label}</a></li>
            ))}
          </ul>
        </nav>
        <AuthorLinks />
      </div>
      <div className="wordmark" aria-hidden="true">
        <span ref={finRef}>fin</span><span ref={flowRef}>flow</span>
      </div>
    </footer>
  );
};
