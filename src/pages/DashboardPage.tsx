// Painel principal com saldo, fluxo mensal, orcamentos, metas e transacoes recentes

import React, { useState } from 'react';
import { calculateSummary, getLatestActiveMonthKey, getRecentTransactions } from '../services/transactionService';
import { getMonthlyCashFlow } from '../services/reportService';
import { getBudgetsWithUsage } from '../services/budgetService';
import { listGoals } from '../services/goalService';
import { getCategories, getPreferences } from '../services/storage';
import { formatCurrency } from '../utils/format';
import { formatDate, formatMonthYear, getCurrentMonthKey, getLastNMonths, getPreviousMonthKey } from '../utils/dates';
import { displayColor } from '../utils/colors';
import { FlowChart } from '../components/charts/FlowChart';
import { GoalRing } from '../components/charts/GoalRing';
import { Scale } from '../components/common/Scale';
import { PageHead } from '../components/layout/PageHead';
import { TransactionModal } from '../components/modals/TransactionModal';
import { useFinflowData } from '../hooks/useFinflowData';
import { Category, FinancialSummary } from '../types';

const ALL = 'todos';

// Nome do mes em minusculas para usar no meio de frases
function monthName(monthKey: string): string {
  return formatMonthYear(monthKey).split(' ')[0].toLowerCase();
}

// Compara o saldo com o do mes anterior em reais, que continua fazendo sentido com saldos negativos
function describeBalance(period: string, summary: FinancialSummary): string {
  if (period === ALL) return 'Soma de todas as transações';

  const previousKey = getPreviousMonthKey(period);
  const previous = calculateSummary(previousKey);
  if (previous.income + previous.expense === 0) return `Sem lançamentos em ${monthName(previousKey)} para comparar`;

  const difference = summary.balance - previous.balance;
  if (Math.abs(difference) < 0.005) return `Igual ao saldo de ${monthName(previousKey)}`;
  return `${formatCurrency(Math.abs(difference))} a ${difference > 0 ? 'mais' : 'menos'} que em ${monthName(previousKey)}`;
}

function describeSpending({ income, expense }: FinancialSummary): string {
  if (income + expense === 0) return 'Nenhum lançamento neste período.';
  if (income === 0) return 'Ainda não entrou nada neste período.';
  return `Você gastou ${Math.round((expense / income) * 100)}% do que recebeu.`;
}

// Reune os indicadores financeiros mais importantes do usuario em tempo real
export const DashboardPage: React.FC = () => {
  // Observa alteracoes nos dados do LocalStorage para recarregar a visualizacao
  useFinflowData();

  const months = getLastNMonths(6);
  const currentMonth = getCurrentMonthKey();
  // Sem escolha do usuario, abre no mes mais recente que tem lancamentos em vez de mostrar tudo zerado
  const openingMonth = getLatestActiveMonthKey(months.map(m => m.key)) ?? currentMonth;

  const [chosenPeriod, setChosenPeriod] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const period = chosenPeriod ?? openingMonth;
  const budgetMonth = period === ALL ? openingMonth : period;

  const userName = getPreferences().userName || 'UserTest';
  const summary = calculateSummary(period);
  const recentTransactions = getRecentTransactions(5);
  const catMap = new Map<string, Category>(getCategories().map(c => [c.id, c]));
  // Os limites mais perto de estourar aparecem primeiro
  const budgets = getBudgetsWithUsage(budgetMonth).sort((a, b) => b.percentage - a.percentage).slice(0, 4);
  const goals = listGoals().slice(0, 3);

  // Os dois lados do razonete dividem a mesma escala
  const biggest = Math.max(1, summary.income, summary.expense);

  const lead = chosenPeriod === null && openingMonth !== currentMonth
    ? `Ainda não há lançamentos em ${monthName(currentMonth)}. Mostrando ${monthName(openingMonth)}.`
    : 'Veja sua vida financeira em um só lugar.';

  return (
    <div>
      <PageHead title={`Olá, ${userName}`} lead={lead}>
        <select
          className="input"
          aria-label="Filtrar por período"
          value={period}
          onChange={(e) => setChosenPeriod(e.target.value)}
        >
          {months.map(m => (
            <option key={m.key} value={m.key}>{m.label}</option>
          ))}
          <option value={ALL}>Todas as transações</option>
        </select>
        <button type="button" className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          Nova transação
        </button>
      </PageHead>

      <div className="board">
        <section className="overview" aria-label="Indicadores financeiros">
          <div className="overview-balance">
            <h2 className="field-label">Saldo do período</h2>
            <p className={`balance-value money ${summary.balance < 0 ? 'is-out' : ''}`}>{formatCurrency(summary.balance)}</p>
            <p>{describeBalance(period, summary)}</p>
          </div>

          <div className="overview-sides">
            <div className="tee">
              <div className="tee-side is-left">
                <h2 className="field-label">Despesas</h2>
                <p className="tee-value money is-out">{formatCurrency(summary.expense)}</p>
                <span className="tee-bar" style={{ transform: `scaleX(${summary.expense / biggest})` }} />
              </div>
              <div className="tee-side">
                <h2 className="field-label">Receitas</h2>
                <p className="tee-value money is-gain">{formatCurrency(summary.income)}</p>
                <span className="tee-bar" style={{ transform: `scaleX(${summary.income / biggest})` }} />
              </div>
            </div>
            <p className="overview-note">{describeSpending(summary)}</p>
          </div>
        </section>

        <section className="panel is-wide">
          <div className="panel-top">
            <h2 className="panel-title">Fluxo financeiro</h2>
            <span className="panel-note">Últimos 6 meses</span>
          </div>
          <FlowChart data={getMonthlyCashFlow(6)} monthKey={period} />
        </section>

        <section className="panel">
          <div className="panel-top">
            <h2 className="panel-title">Orçamentos de {monthName(budgetMonth)}</h2>
            <a href="#/orcamentos" className="link">Ver todos</a>
          </div>
          {budgets.length === 0 ? (
            <p className="muted">Nenhum limite definido para este mês.</p>
          ) : (
            <ul className="limit-list">
              {budgets.map(({ budget, category, spent, percentage, status }) => (
                <li key={budget.id}>
                  <span className="distribution-line">
                    <strong className="category-name">{category?.name || 'Outras'}</strong>
                    <span className={status === 'exceeded' ? 'is-out' : status === 'warning' ? 'is-warning' : 'muted'}>
                      {percentage}% usado
                    </span>
                  </span>
                  <Scale
                    percentage={percentage}
                    label={`Uso do orçamento de ${category?.name || 'Outras'}`}
                    hasMark={status === 'warning'}
                    isExceeded={status === 'exceeded'}
                  />
                  <span className="panel-note money">{formatCurrency(spent)} de {formatCurrency(budget.limitAmount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel is-wide">
          <div className="panel-top">
            <h2 className="panel-title">Transações recentes</h2>
            <a href="#/transacoes" className="link">Ver todas</a>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="muted">Nenhuma transação registrada.</p>
          ) : (
            <ul className="recent-list">
              {recentTransactions.map(t => {
                const isIncome = t.type === 'receita';
                const category = catMap.get(t.categoryId);
                return (
                  <li key={t.id}>
                    <strong className="recent-name">{t.description}</strong>
                    <span className="category-name muted">
                      <span className="category-dot" style={{ backgroundColor: displayColor(category?.color) }} />
                      {category?.name || 'Outras'}
                    </span>
                    <span className="recent-date muted">{formatDate(t.date, 'relative')}</span>
                    <span className={`recent-amount money ${isIncome ? 'is-gain' : 'is-out'}`}>
                      {isIncome ? '+' : '−'}{formatCurrency(t.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-top">
            <h2 className="panel-title">Metas de economia</h2>
            <a href="#/orcamentos" className="link">Ver metas</a>
          </div>
          {goals.length === 0 ? (
            <p className="muted">Nenhuma meta criada.</p>
          ) : (
            <>
              <div className="goals-total">
                <GoalRing percentage={summary.goalsPercent} size={84} />
                <p>do total que você quer juntar já está guardado</p>
              </div>
              <ul className="goals-mini">
                {goals.map(goal => (
                  <li key={goal.id}>
                    <span className="category-name">{goal.name}</span>
                    <strong className="money">
                      {goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0}%
                    </strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <TransactionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};
