// Gerenciamento e organizacao de categorias com protecao de integridade referencial

import React, { useState } from 'react';
import { listCategories, deleteCategory, canDeleteCategory } from '../services/categoryService';
import { Category, TransactionType } from '../types';
import { displayColor } from '../utils/colors';
import { Icon } from '../components/common/Icon';
import { RowActions } from '../components/common/RowActions';
import { PageHead } from '../components/layout/PageHead';
import { CategoryModal } from '../components/modals/CategoryModal';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { Modal } from '../components/common/Modal';
import { useFinflowData } from '../hooks/useFinflowData';

// Exibe as categorias divididas entre receitas e despesas com opcao de personalizacao
export const CategoriesPage: React.FC = () => {
  useFinflowData();

  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);
  const [defaultType, setDefaultType] = useState<TransactionType>('despesa');

  // Estados para exclusao e aviso de integridade
  const [catToDelete, setCatToDelete] = useState<Category | null>(null);
  const [integrityWarning, setIntegrityWarning] = useState<{ category: Category; count: number } | null>(null);

  const allCategories = listCategories();
  const filtered = search.trim()
    ? allCategories.filter((c: Category) => c.name.toLowerCase().includes(search.toLowerCase()))
    : allCategories;

  const columns: Array<{ type: TransactionType; title: string; empty: string }> = [
    { type: 'despesa', title: 'Despesas', empty: 'Nenhuma categoria de despesa encontrada.' },
    { type: 'receita', title: 'Receitas', empty: 'Nenhuma categoria de receita encontrada.' }
  ];

  const handleNew = (type: TransactionType = 'despesa') => {
    setDefaultType(type);
    setCategoryToEdit(null);
    setIsModalOpen(true);
  };

  const handleEdit = (cat: Category) => {
    setCategoryToEdit(cat);
    setDefaultType(cat.type);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (cat: Category) => {
    const check = canDeleteCategory(cat.id);
    if (!check.canDelete) {
      setIntegrityWarning({ category: cat, count: check.usageCount });
    } else {
      setCatToDelete(cat);
    }
  };

  const handleConfirmDelete = () => {
    if (catToDelete) {
      deleteCategory(catToDelete.id);
      setCatToDelete(null);
    }
  };

  return (
    <div>
      <PageHead lines={['Suas', 'categorias']} lead="Organize os lançamentos para relatórios e filtros consistentes.">
        <label className="search">
          <Icon name="busca" />
          <input
            type="search"
            className="input"
            placeholder="Buscar categoria"
            aria-label="Buscar categoria"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <button type="button" className="btn btn-primary" onClick={() => handleNew('despesa')}>
          Nova categoria
        </button>
      </PageHead>

      {/* Despesas a esquerda e receitas a direita da regua, como no razonete do painel */}
      <div className="category-columns">
        {columns.map(column => {
          const list = filtered.filter((c: Category) => c.type === column.type);
          return (
            <section key={column.type} aria-labelledby={`heading-${column.type}`}>
              <div className="category-head">
                <h2 id={`heading-${column.type}`} className="panel-title">{column.title}</h2>
                <span className="panel-note">{list.length} {list.length === 1 ? 'categoria' : 'categorias'}</span>
              </div>
              {list.length === 0 ? (
                <p className="muted">{column.empty}</p>
              ) : (
                <ul>
                  {list.map((cat: Category) => (
                    <li key={cat.id} className="category-row">
                      <span className="category-name">
                        <span className="category-dot" style={{ backgroundColor: displayColor(cat.color) }} />
                        <strong>{cat.name}</strong>
                      </span>
                      <RowActions itemName={cat.name} onEdit={() => handleEdit(cat)} onDelete={() => handleDeleteClick(cat)} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setCategoryToEdit(null);
        }}
        categoryToEdit={categoryToEdit}
        defaultType={defaultType}
      />

      <ConfirmModal
        isOpen={Boolean(catToDelete)}
        onClose={() => setCatToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir categoria"
        message={`Deseja realmente apagar a categoria "${catToDelete?.name}"? Esta ação removerá a opção de novos lançamentos.`}
      />

      <Modal
        isOpen={Boolean(integrityWarning)}
        onClose={() => setIntegrityWarning(null)}
        title="Categoria em uso ativo"
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setIntegrityWarning(null)}>
            Entendido
          </button>
        }
      >
        <p>
          A categoria <strong>{integrityWarning?.category.name}</strong> não pode ser excluída diretamente pois possui{' '}
          <strong>{integrityWarning?.count} movimentação(ões) vinculada(s)</strong>.
        </p>
        <p className="muted">
          Para proteger a consistência dos seus relatórios, reclassifique essas transações para outra categoria antes de removê-la.
        </p>
      </Modal>
    </div>
  );
};

