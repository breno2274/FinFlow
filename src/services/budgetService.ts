// Regras de negocio para limites de gastos mensais por categoria e alertas de estouro

import { Budget, BudgetUsage, BudgetStatus } from '../types';
import { UserError } from './errors';
import { createRecord, getBudgets, getCategories, getTransactions, removeRecord, updateRecord } from './storage';
import { isDateInMonth } from '../utils/dates';

// Retorna todos os orcamentos cadastrados
export function listBudgets(monthKey?: string): Budget[] {
  const all = getBudgets();
  if (!monthKey || monthKey === 'todos') return all;
  return all.filter(b => b.monthKey === monthKey);
}

// Dois limites para a mesma categoria no mesmo mes mostrariam contas contraditorias
function requireOnlyOne(data: Omit<Budget, 'id'>, id?: string): void {
  if (getBudgets().some(b => b.id !== id && b.categoryId === data.categoryId && b.monthKey === data.monthKey)) {
    throw new UserError('Já existe um orçamento para esta categoria neste mês. Edite o que já existe.');
  }
}

// Cria um novo limite de orcamento para uma categoria no mes
export async function createBudget(data: Omit<Budget, 'id'>): Promise<Budget> {
  requireOnlyOne(data);
  return createRecord('budgets', data);
}

// Atualiza categoria, limite ou mes de um orcamento existente
export async function updateBudget(id: string, data: Omit<Budget, 'id'>): Promise<Budget> {
  requireOnlyOne(data, id);
  return updateRecord('budgets', id, data);
}

// Exclui um orcamento
export function deleteBudget(id: string): Promise<void> {
  return removeRecord('budgets', id);
}

// Confronta as despesas reais do mes com os limites cadastrados para gerar barras e alertas visuais
export function getBudgetsWithUsage(monthKey: string): BudgetUsage[] {
  const budgets = listBudgets(monthKey);
  const transactions = getTransactions().filter(t => t.type === 'despesa' && isDateInMonth(t.date, monthKey));
  const categories = getCategories();
  const catMap = new Map(categories.map(c => [c.id, c]));

  // Agrupa os gastos reais por categoria no mes selecionado
  const spentByCat = new Map<string, number>();
  for (const t of transactions) {
    const current = spentByCat.get(t.categoryId) || 0;
    spentByCat.set(t.categoryId, current + t.amount);
  }

  return budgets.map(budget => {
    const category = catMap.get(budget.categoryId) || null;
    const spent = spentByCat.get(budget.categoryId) || 0;
    const remaining = Math.max(0, budget.limitAmount - spent);
    const percentage = budget.limitAmount > 0
      ? Math.round((spent / budget.limitAmount) * 100)
      : 0;

    // Compara em centavos: a porcentagem arredondada diria que 99,6% ja passou do limite
    let status: BudgetStatus = 'normal';
    if (Math.round(spent * 100) > Math.round(budget.limitAmount * 100)) {
      status = 'exceeded';
    } else if (percentage >= 80) {
      status = 'warning';
    }

    return {
      budget,
      category,
      spent,
      remaining,
      percentage,
      status
    };
  });
}

