// Dados de exemplo da demonstracao, sempre montados em volta do mes atual

import { Budget, Category, FinflowData, Goal, Transaction, TransactionType } from '../types';
import { getLastNMonths } from '../utils/dates';

const CATEGORIES: Category[] = [
  { id: 'cat-rec-1', name: 'Salário', type: 'receita', color: '#329B76' },
  { id: 'cat-rec-2', name: 'Bônus e Prêmios', type: 'receita', color: '#76B8B2' },
  { id: 'cat-rec-3', name: 'Investimentos', type: 'receita', color: '#6E9BD9' },
  { id: 'cat-rec-4', name: 'Outras entradas', type: 'receita', color: '#A9DDBA' },
  { id: 'cat-desp-1', name: 'Moradia', type: 'despesa', color: '#4D9690' },
  { id: 'cat-desp-2', name: 'Alimentação', type: 'despesa', color: '#76B8B2' },
  { id: 'cat-desp-3', name: 'Transporte', type: 'despesa', color: '#6E9BD9' },
  { id: 'cat-desp-4', name: 'Saúde', type: 'despesa', color: '#D96868' },
  { id: 'cat-desp-5', name: 'Lazer', type: 'despesa', color: '#E5A83B' }
];

// Meses atras, dia, descricao, valor, tipo, categoria e observacao
type Sample = [number, number, string, number, TransactionType, string, string?];

const SAMPLES: Sample[] = [
  [0, 15, 'Salário mensal', 4500, 'receita', 'cat-rec-1', 'Depósito em conta corrente'],
  [0, 14, 'Supermercado', 185.4, 'despesa', 'cat-desp-2', 'Compras da semana'],
  [0, 12, 'Internet fibra', 99.9, 'despesa', 'cat-desp-1', 'Mensalidade da banda larga'],
  [0, 10, 'Bônus de desempenho', 700, 'receita', 'cat-rec-2', 'Premiação por metas da equipe'],
  [0, 8, 'Cinema e pipoca', 48, 'despesa', 'cat-desp-5', 'Lazer de fim de semana'],
  [0, 5, 'Participação nos Lucros (PLR)', 1600, 'receita', 'cat-rec-2', 'Pagamento semestral de PLR'],
  [0, 5, 'Feira hortifrúti', 146.7, 'despesa', 'cat-desp-2', 'Alimentos frescos'],
  [0, 3, 'Condomínio e luz', 700, 'despesa', 'cat-desp-1', 'Contas fixas de moradia'],
  [0, 2, 'Combustível', 200, 'despesa', 'cat-desp-3', 'Abastecimento mensal'],
  [1, 5, 'Salário', 4500, 'receita', 'cat-rec-1'],
  [1, 18, 'Bônus trimestral', 850, 'receita', 'cat-rec-2'],
  [1, 20, 'Despesas gerais', 1620, 'despesa', 'cat-desp-1'],
  [2, 5, 'Salário', 4500, 'receita', 'cat-rec-1'],
  [2, 15, 'Despesas gerais', 1780, 'despesa', 'cat-desp-2'],
  [3, 5, 'Salário', 4500, 'receita', 'cat-rec-1'],
  [3, 22, 'Despesas gerais', 1450, 'despesa', 'cat-desp-1'],
  [4, 5, 'Salário', 4500, 'receita', 'cat-rec-1'],
  [4, 19, 'Despesas gerais', 1530, 'despesa', 'cat-desp-3'],
  [5, 5, 'Salário', 4500, 'receita', 'cat-rec-1'],
  [5, 18, 'Despesas gerais', 1390, 'despesa', 'cat-desp-2']
];

const BUDGETS: Array<[string, number]> = [
  ['cat-desp-2', 900],
  ['cat-desp-3', 350],
  ['cat-desp-5', 250],
  ['cat-desp-1', 1500]
];

// Ultimo dia do mes que fica a `monthsAhead` meses de hoje
function endOfMonth(today: Date, monthsAhead: number): string {
  const d = new Date(today.getFullYear(), today.getMonth() + monthsAhead + 1, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDemoData(): FinflowData {
  const today = new Date();
  const months = getLastNMonths(6).reverse();

  const transactions = SAMPLES.map(([monthsAgo, day, description, amount, type, categoryId, notes], i): Transaction => {
    // No comeco do mes os exemplos se juntam no dia de hoje, para nenhum ficar no futuro
    const pastDay = monthsAgo === 0 ? Math.min(day, today.getDate()) : day;
    return {
      id: `tx-${String(SAMPLES.length - i).padStart(3, '0')}`,
      description,
      amount,
      type,
      categoryId,
      date: `${months[monthsAgo].key}-${String(pastDay).padStart(2, '0')}`,
      notes
    };
  });

  const budgets = BUDGETS.map(([categoryId, limitAmount], i): Budget => ({
    id: `bg-${i + 1}`,
    categoryId,
    limitAmount,
    monthKey: months[0].key
  }));

  const goals: Goal[] = [
    { id: 'goal-1', name: 'Viagem de férias', targetAmount: 5000, currentAmount: 3000, targetDate: endOfMonth(today, 2), color: '#76B8B2' },
    { id: 'goal-2', name: 'Reserva de emergência', targetAmount: 10000, currentAmount: 7200, targetDate: endOfMonth(today, 8), color: '#4D9690' }
  ];

  return { profile: { name: 'Visitante', theme: 'light' }, categories: CATEGORIES, transactions, budgets, goals };
}
