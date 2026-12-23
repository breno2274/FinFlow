// Regras de negocio para gestao de categorias e protecao contra exclusao acidental de dados vinculados

import { Category, TransactionType } from '../types';
import { UserError } from './errors';
import { createRecord, getBudgets, getCategories, getTransactions, removeRecord, updateRecord } from './storage';

// Lista categorias cadastradas, permitindo filtro opcional por tipo
export function listCategories(type?: TransactionType): Category[] {
  const categories = getCategories();
  if (!type) return categories;
  return categories.filter(c => c.type === type);
}

// Nomes iguais no mesmo tipo confundiriam os filtros e os relatorios
function requireUniqueName(data: Omit<Category, 'id'>, id?: string): void {
  const name = data.name.trim().toLowerCase();
  if (getCategories().some(c => c.id !== id && c.type === data.type && c.name.toLowerCase() === name)) {
    throw new UserError('Já existe uma categoria com este nome.');
  }
}

// Cria uma nova categoria com cor personalizada
export async function createCategory(data: Omit<Category, 'id'>): Promise<Category> {
  requireUniqueName(data);
  return createRecord('categories', data);
}

// Atualiza nome, cor ou tipo. O tipo nao muda se ja houver registros na categoria
export async function updateCategory(id: string, data: Omit<Category, 'id'>): Promise<Category> {
  requireUniqueName(data, id);
  const current = getCategories().find(c => c.id === id);
  const isInUse = !canDeleteCategory(id).canDelete || getBudgets().some(b => b.categoryId === id);
  if (current && current.type !== data.type && isInUse) {
    throw new UserError('Esta categoria já está em uso, então não dá para trocar entre despesa e receita.');
  }
  return updateRecord('categories', id, data);
}

// Verifica se existem transacoes vinculadas a uma categoria para impedir dados orfaos
export function canDeleteCategory(id: string): { canDelete: boolean; usageCount: number } {
  const transactions = getTransactions();
  const usageCount = transactions.filter(t => t.categoryId === id).length;
  return {
    canDelete: usageCount === 0,
    usageCount
  };
}

// Remove uma categoria sem transacoes. Os orcamentos dela saem junto
export async function deleteCategory(id: string): Promise<void> {
  if (!canDeleteCategory(id).canDelete) {
    throw new UserError('Esta categoria tem transações. Mude a categoria delas antes de excluir.');
  }
  return removeRecord('categories', id);
}
