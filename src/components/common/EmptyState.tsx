// Texto explicativo para listas que ainda nao possuem itens cadastrados

import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}

// Diz o que falta e oferece o proximo passo
export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, actionText, onAction }) => (
  <div className="empty-state">
    <h3 className="empty-state-title">{title}</h3>
    <p>{description}</p>
    {actionText && onAction && (
      <button type="button" className="btn btn-primary" onClick={onAction}>
        {actionText}
      </button>
    )}
  </div>
);
