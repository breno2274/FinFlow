// Cabecalho das telas internas: titulo, apoio e acoes na mesma faixa

import React from 'react';

interface PageHeadProps {
  title: string;
  lead: string;
  children?: React.ReactNode;
}

export const PageHead: React.FC<PageHeadProps> = ({ title, lead, children }) => (
  <header className="page-head">
    <div>
      <h1 className="page-title">{title}</h1>
      <p className="page-lead">{lead}</p>
    </div>
    {children && <div className="page-actions">{children}</div>}
  </header>
);
