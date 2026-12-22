// Par de botoes Editar e Excluir usado em lancamentos, orcamentos, metas e categorias

import React from 'react';
import { Icon } from './Icon';

interface RowActionsProps {
  itemName: string;
  onEdit: () => void;
  onDelete: () => void;
}

// O nome do item entra no rotulo para diferenciar os botoes em leitores de tela
export const RowActions: React.FC<RowActionsProps> = ({ itemName, onEdit, onDelete }) => (
  <div className="row-actions">
    <button type="button" className="icon-btn" title="Editar" aria-label={`Editar ${itemName}`} onClick={onEdit}>
      <Icon name="editar" size={16} />
    </button>
    <button type="button" className="icon-btn is-danger" title="Excluir" aria-label={`Excluir ${itemName}`} onClick={onDelete}>
      <Icon name="excluir" size={16} />
    </button>
  </div>
);
