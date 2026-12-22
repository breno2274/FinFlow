// Cabecalho das telas internas: titulo em degraus a partir da regua, apoio e acoes

import React from 'react';

interface PageHeadProps {
  lines: string[];
  lead: string;
  children?: React.ReactNode;
}

export const PageHead: React.FC<PageHeadProps> = ({ lines, lead, children }) => (
  <header className="page-head">
    <div>
      <h1 className="page-title">
        {lines.map((line, i) => (
          <span className="line" key={line}>{line}{i < lines.length - 1 ? ' ' : ''}</span>
        ))}
      </h1>
      <p className="page-lead">{lead}</p>
    </div>
    {children && <div className="page-actions">{children}</div>}
  </header>
);
