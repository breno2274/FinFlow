// Texto explicativo para listas que ainda nao possuem itens cadastrados

import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  // Nivel do titulo, conforme a lista fique direto na pagina ou dentro de uma secao
  heading?: 'h2' | 'h3';
}

// Diz o que falta e oferece o proximo passo
export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, actionText, onAction, heading: Heading = 'h3' }) => (
  <div className="empty-state">
    <Heading className="empty-state-title">{title}</Heading>
    <p>{description}</p>
    {actionText && onAction && (
      <button type="button" className="btn btn-primary" onClick={onAction}>
        {actionText}
      </button>
    )}
  </div>
);
