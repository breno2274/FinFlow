// Regras de negocio para criacao, edicao, exclusao e calculos de movimentacoes financeiras

import { Transaction, TransactionType, FinancialSummary } from '../types';
import { createRecord, getCategories, getGoals, getTransactions, removeRecord, updateRecord } from './storage';
import { isDateInMonth, getPreviousMonthKey } from '../utils/dates';

export interface ListTransactionsOptions {
  search?: string;
  type?: 'todos' | TransactionType;
  categoryId?: string;
  monthKey?: string;
  page?: number;
  pageSize?: number;
}

export interface ListTransactionsResult {
  items: Transaction[];
  totalItems: number;
  totalPages: number;
  page: number;
}

// Filtra e pagina transacoes com busca em descricao e nome de categoria
export function listTransactions(options: ListTransactionsOptions = {}): ListTransactionsResult {
  const {
    search = '',
    type = 'todos',
    categoryId = 'todos',
    monthKey = 'todos',
    page = 1,
    pageSize = 10
  } = options;

  let list = getTransactions();
  const categories = getCategories();
  const catMap = new Map(categories.map(c => [c.id, c.name.toLowerCase()]));

  // Aplica busca textual combinada por descricao e categoria
  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    list = list.filter(t => {
      const descMatches = t.description.toLowerCase().includes(term);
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

  // Da mais recente para a mais antiga
  list.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  // Realiza o fatiamento para paginacao da tabela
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
  return listTransactions({ pageSize: limit }).items;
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

  const balance = income - expense;

  let balanceChange: number | null = null;

  if (monthKey !== 'todos') {
    const previous = transactions.filter(t => isDateInMonth(t.date, getPreviousMonthKey(monthKey)));
    if (previous.length > 0) {
      balanceChange = balance - previous.reduce((sum, t) => sum + (t.type === 'receita' ? t.amount : -t.amount), 0);
    }
  }

  // Calcula taxa geral de conclusao das metas ativas
  const goals = getGoals();
  let totalTarget = 0;
  let totalCurrent = 0;

  for (const g of goals) {
    totalTarget += g.targetAmount;
    totalCurrent += g.currentAmount;
  }

  const goalsPercent = totalTarget > 0 ? Math.min(100, Math.round((totalCurrent / totalTarget) * 100)) : 0;

  return {
    balance,
    income,
    expense,
    goalsPercent,
    balanceChange
  };
}

