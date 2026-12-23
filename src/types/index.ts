// Modelos de dados e contratos de tipos compartilhados em todo o Finflow

// Define se uma movimentacao financeira representa entrada ou saida de dinheiro
export type TransactionType = 'receita' | 'despesa';

// Representa um lancamento financeiro individual registrado pelo usuario
export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  date: string;
  notes?: string;
}

// Representa uma categoria usada para classificar receitas e despesas
export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
}

// Limite maximo de gastos estipulado para uma categoria especifica em determinado mes
export interface Budget {
  id: string;
  categoryId: string;
  limitAmount: number;
  monthKey: string;
}

// Status de consumo de um orcamento baseado na porcentagem utilizada
export type BudgetStatus = 'normal' | 'warning' | 'exceeded';

// Agrega os dados calculados de consumo de um orcamento no mes selecionado
export interface BudgetUsage {
  budget: Budget;
  category: Category | null;
  spent: number;
  remaining: number;
  percentage: number;
  status: BudgetStatus;
}

// Objetivo de economia com acompanhamento de progresso percentual
export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  color: string;
}

export type Theme = 'light' | 'dark';

// Quem esta usando o Finflow
export interface Profile {
  name: string;
  email: string;
  theme: Theme;
  // Falso em contas antigas, que ainda nao guardaram um codigo para o caso de esquecer a senha
  hasRecoveryCode: boolean;
}

// Listas que formam os dados financeiros de uma pessoa
export interface Records {
  transactions: Transaction;
  categories: Category;
  budgets: Budget;
  goals: Goal;
}

export type FinflowData = { [K in keyof Records]: Array<Records[K]> } & { profile: Profile };

// Indicadores consolidados exibidos nos cartoes do painel
export interface FinancialSummary {
  balance: number;
  income: number;
  expense: number;
  goalsPercent: number;
  // Diferenca em reais para o saldo do mes anterior. Nulo quando nao ha com o que comparar
  balanceChange: number | null;
}

// Ponto individual do grafico de fluxo financeiro mensal em curvas suaves
export interface CashFlowPoint {
  monthKey: string;
  label: string;
  short: string;
  income: number;
  expense: number;
}

// Distribuicao percentual de gastos por categoria para relatorios analiticos
export interface CategoryDistribution {
  categoryId: string;
  categoryName: string;
  color: string;
  amount: number;
  percentage: number;
}

