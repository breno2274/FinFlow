// Moldura das telas de entrada e de cadastro

import React from 'react';
import { Brand } from '../brand/Brand';

interface AccessLayoutProps {
  title: string;
  lead: string;
  children: React.ReactNode;
}

export const AccessLayout: React.FC<AccessLayoutProps> = ({ title, lead, children }) => (
  <main className="auth">
    <div className="auth-side">
      <Brand />
      <p className="display">
        <span className="line">Seu dinheiro,</span>
        <span className="line">organizado.</span>
      </p>
      <a href="#/" className="link">Voltar ao início</a>
    </div>

    <div className="auth-form">
      <h1 className="page-title"><span className="line">{title}</span></h1>
      <p className="page-lead">{lead}</p>
      {children}
    </div>
  </main>
);
