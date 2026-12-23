// Moldura das telas de entrada, cadastro e recuperacao da senha

import React, { useEffect, useRef } from 'react';
import { Brand } from '../brand/Brand';
import { focusContent } from '../../utils/focus';

interface AccessLayoutProps {
  title: string;
  lead: string;
  children: React.ReactNode;
}

export const AccessLayout: React.FC<AccessLayoutProps> = ({ title, lead, children }) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownTitle = useRef(title);

  // A tela pode mudar de etapa sem mudar de endereco, como do cadastro para o codigo de recuperacao
  useEffect(() => {
    if (shownTitle.current === title) return;
    shownTitle.current = title;
    window.scrollTo({ top: 0, behavior: 'instant' });
    focusContent(headingRef.current);
  }, [title]);

  return (
    <main className="auth">
      <div className="auth-side">
        <Brand />
        <p className="display">
          <span className="line">Seu dinheiro,</span>{' '}
          <span className="line">organizado.</span>
        </p>
        <a href="#/" className="link">Voltar ao início</a>
      </div>

      <div className="auth-form">
        <h1 className="page-title" ref={headingRef}><span className="line">{title}</span></h1>
        <p className="page-lead">{lead}</p>
        {children}
      </div>
    </main>
  );
};
