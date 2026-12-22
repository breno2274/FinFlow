// Listagem completa de movimentacoes financeiras com filtros multifatoriais, paginacao e extrato em CSV

import React, { useState } from 'react';
import { listTransactions, deleteTransaction } from '../services/transactionService';
import { getCategories } from '../services/storage';
import { Transaction, TransactionType, Category } from '../types';
import { formatCurrency } from '../utils/format';
import { formatDate, getLastNMonths } from '../utils/dates';
import { exportTransactionsToCSV } from '../utils/csv';
import { displayColor } from '../utils/colors';
import { Icon } from '../components/common/Icon';
import { RowActions } from '../components/common/RowActions';
import { PageHead } from '../components/layout/PageHead';
import { EmptyState } from '../components/common/EmptyState';
import { TransactionModal } from '../components/modals/TransactionModal';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { useFinflowData } from '../hooks/useFinflowData';

// Exibe a tabela interativa de transacoes com busca em tempo real e acoes de edicao
export const TransactionsPage: React.FC = () => {
  useFinflowData();

  const [search, setSearch] = useState('');
  const [type, setType] = useState<'todos' | TransactionType>('todos');
  const [categoryId, setCategoryId] = useState('todos');
  const [monthKey, setMonthKey] = useState('todos');
  const [page, setPage] = useState(1);

  // Estados de controle para modais de formulario e exclusao
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);

  const categories = getCategories();
  const catMap = new Map<string, Category>(categories.map((c: Category) => [c.id, c]));
  const monthOptions = getLastNMonths(12);

  const { items, totalItems, totalPages, page: currentPage } = listTransactions({
    search,
    type,
    categoryId,
    monthKey,
    page,
    pageSize: 10
  });

  // Limpa todos os filtros retornando aos parametros padrao
  const handleClearFilters = () => {
    setSearch('');
    setType('todos');
    setCategoryId('todos');
    setMonthKey('todos');
    setPage(1);
  };

  const hasFilters = Boolean(search) || type !== 'todos' || categoryId !== 'todos' || monthKey !== 'todos';

  const handleEdit = (tx: Transaction) => {
    setTxToEdit(tx);
    setIsModalOpen(true);
  };

  const handleNew = () => {
    setTxToEdit(null);
    setIsModalOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (txToDelete) {
      deleteTransaction(txToDelete.id);
      setTxToDelete(null);
    }
  };

  const handleExportCSV = () => {
    const allFiltered = listTransactions({
      search,
      type,
      categoryId,
      monthKey,
      page: 1,
      pageSize: 9999
    }).items;
    exportTransactionsToCSV(allFiltered, categories);
  };

  return (
    <div>
      <PageHead lines={['Registro de', 'transações']} lead="Encontre, filtre e gerencie suas movimentações financeiras.">
        <button type="button" className="btn btn-secondary" onClick={handleExportCSV} title="Baixar extrato para Excel">
          Exportar CSV
        </button>
        <button type="button" className="btn btn-primary" onClick={handleNew}>
          Nova transação
        </button>
      </PageHead>

      <div className="filters">
        <label className="search">
          <Icon name="busca" />
          <input
            type="search"
            className="input"
            placeholder="Buscar transação"
            aria-label="Buscar movimentações"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>

        <select
          className="input"
          aria-label="Filtrar por data"
          value={monthKey}
          onChange={(e) => {
            setMonthKey(e.target.value);
            setPage(1);
          }}
        >
          <option value="todos">Todas as datas</option>
          {monthOptions.map((m: { key: string; label: string }) => (
            <option key={m.key} value={m.key}>{m.label}</option>
          ))}
        </select>

        <select
          className="input"
          aria-label="Filtrar por tipo"
          value={type}
          onChange={(e) => {
            setType(e.target.value as 'todos' | TransactionType);
            setPage(1);
          }}
        >
          <option value="todos">Todos os tipos</option>
          <option value="receita">Receitas</option>
          <option value="despesa">Despesas</option>
        </select>

        <select
          className="input"
          aria-label="Filtrar por categoria"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
        >
          <option value="todos">Todas as categorias</option>
          {categories.map((c: Category) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <button type="button" className="btn btn-secondary btn-sm" disabled={!hasFilters} onClick={handleClearFilters}>
          Limpar filtros
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Nenhuma movimentação encontrada"
          description={hasFilters
            ? 'Ajuste ou limpe os filtros para ver suas transações.'
            : 'Registre a primeira receita ou despesa para começar o seu extrato.'}
          actionText="Nova transação"
          onAction={handleNew}
        />
      ) : (
        <>
          <table className="ledger">
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Descrição</th>
                <th scope="col">Categoria</th>
                <th scope="col">Tipo</th>
                <th scope="col" className="is-right">Valor</th>
                <th scope="col"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((t: Transaction) => {
                const category = catMap.get(t.categoryId);
                const isIncome = t.type === 'receita';
                return (
                  <tr key={t.id}>
                    <td className="cell-date">{formatDate(t.date, 'full')}</td>
                    <td className="cell-desc">
                      <strong>{t.description}</strong>
                      {t.notes && <span className="panel-note">{t.notes}</span>}
                    </td>
                    <td className="cell-category">
                      <span className="category-name">
                        {category && <span className="category-dot" style={{ backgroundColor: displayColor(category.color) }} />}
                        {category?.name || 'Outras'}
                      </span>
                    </td>
                    <td className="cell-type">{isIncome ? 'Receita' : 'Despesa'}</td>
                    <td className={`cell-amount money ${isIncome ? 'is-gain' : 'is-out'}`}>
                      {isIncome ? '+' : '−'}{formatCurrency(t.amount)}
                    </td>
                    <td className="cell-actions">
                      <RowActions itemName={t.description} onEdit={() => handleEdit(t)} onDelete={() => setTxToDelete(t)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Páginas do extrato">
              <span className="muted">Mostrando {items.length} de {totalItems} movimentações</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Anterior
              </button>
              <span>Página {currentPage} de {totalPages}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                Próxima
              </button>
            </nav>
          )}
        </>
      )}

      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setTxToEdit(null);
        }}
        transactionToEdit={txToEdit}
      />

      <ConfirmModal
        isOpen={Boolean(txToDelete)}
        onClose={() => setTxToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Excluir transação"
        message={`Deseja realmente apagar a transação "${txToDelete?.description}" no valor de ${txToDelete ? formatCurrency(txToDelete.amount) : ''}? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
      />
    </div>
  );
};

