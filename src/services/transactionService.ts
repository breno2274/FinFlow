// Regras de negocio para criacao, edicao, exclusao e calculos de movimentacoes financeiras

import { Transaction, TransactionType, FinancialSummary } from '../types';
import { createRecord, getCategories, getTransactions, removeRecord, updateRecord } from './storage';
import { isDateInMonth, getPreviousMonthKey } from '../utils/dates';
import { roundMoney, toSearchText } from '../utils/format';
import { getGoalsProgress } from './goalService';

export interface TransactionFilters {
  search?: string;
  type?: 'todos' | TransactionType;
  categoryId?: string;
  monthKey?: string;
}

export interface ListTransactionsOptions extends TransactionFilters {
  page?: number;
  pageSize?: number;
}

export interface ListTransactionsResult {
  items: Transaction[];
  totalItems: number;
  totalPages: number;
  page: number;
}

// Todas as transacoes que passam pelos filtros, da mais recente para a mais antiga. A busca olha a descricao e a categoria
export function filterTransactions(filters: TransactionFilters = {}): Transaction[] {
  const { search = '', type = 'todos', categoryId = 'todos', monthKey = 'todos' } = filters;

  let list = getTransactions();
  const categories = getCategories();
  const catMap = new Map(categories.map(c => [c.id, toSearchText(c.name)]));

  // Aplica busca textual combinada por descricao e categoria
  const term = toSearchText(search);
  if (term) {
    list = list.filter(t => {
      const descMatches = toSearchText(t.description).includes(term);
      const catName = catMap.get(t.categoryId) || '';
      const catMatches = catName.includes(term);
      return descMatches || catMatches;
    });
  }

  // Filtra por receita ou despesa
  if (type && type !== 'todos') {
    list = list.filter(t => t.type === type);
  }

  // Filtra por categoria especifica
  if (categoryId && categoryId !== 'todos') {
    list = list.filter(t => t.categoryId === categoryId);
  }

  // Filtra pelo mes especificado no formato YYYY-MM
  if (monthKey && monthKey !== 'todos') {
    list = list.filter(t => isDateInMonth(t.date, monthKey));
  }

  return list.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

// Uma pagina da lista filtrada
export function listTransactions(options: ListTransactionsOptions = {}): ListTransactionsResult {
  const { page = 1, pageSize = 10, ...filters } = options;
  const list = filterTransactions(filters);

  const totalItems = list.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedItems = list.slice(startIndex, startIndex + pageSize);

  return {
    items: paginatedItems,
    totalItems,
    totalPages,
    page: currentPage
  };
}

// Cadastra uma nova receita ou despesa
export function createTransaction(data: Omit<Transaction, 'id'>): Promise<Transaction> {
  return createRecord('transactions', data);
}

// Atualiza os dados de uma transacao existente
export function updateTransaction(id: string, data: Partial<Omit<Transaction, 'id'>>): Promise<Transaction> {
  return updateRecord('transactions', id, data);
}

// Remove permanentemente uma movimentacao financeira
export function deleteTransaction(id: string): Promise<void> {
  return removeRecord('transactions', id);
}

// Retorna as transacoes mais recentes para o card da pagina inicial
export function getRecentTransactions(limit = 5): Transaction[] {
  return filterTransactions().slice(0, limit);
}

// Soma receitas e despesas do periodo e compara o saldo com o do mes anterior
export function calculateSummary(monthKey: string = 'todos'): FinancialSummary {
  const transactions = getTransactions();

  // Filtra movimentacoes do periodo selecionado
  const currentTxs = monthKey === 'todos'
    ? transactions
    : transactions.filter(t => isDateInMonth(t.date, monthKey));

  let income = 0;
  let expense = 0;

  for (const t of currentTxs) {
    if (t.type === 'receita') {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  }

  income = roundMoney(income);
  expense = roundMoney(expense);
  const balance = roundMoney(income - expense);

  let balanceChange: number | null = null;

  if (monthKey !== 'todos') {
    const previous = transactions.filter(t => isDateInMonth(t.date, getPreviousMonthKey(monthKey)));
    if (previous.length > 0) {
      balanceChange = roundMoney(balance - previous.reduce((sum, t) => sum + (t.type === 'receita' ? t.amount : -t.amount), 0));
    }
  }

  return {
    balance,
    income,
    expense,
    goalsPercent: getGoalsProgress(),
    balanceChange
  };
}

