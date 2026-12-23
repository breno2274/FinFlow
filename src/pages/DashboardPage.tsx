// Painel principal com saldo, razonete do periodo, grafico de fluxo e transacoes recentes

import React, { useState } from 'react';
import { calculateSummary, getRecentTransactions } from '../services/transactionService';
import { getMonthlyCashFlow } from '../services/reportService';
import { getCategories, getProfile } from '../services/storage';
import { formatCurrency } from '../utils/format';
import { formatDate, getCurrentMonthKey, getLastNMonths } from '../utils/dates';
import { FlowChart } from '../components/charts/FlowChart';
import { GoalRing } from '../components/charts/GoalRing';
import { PageHead } from '../components/layout/PageHead';
import { TransactionModal } from '../components/modals/TransactionModal';
import { useFinflowData } from '../hooks/useFinflowData';
import { Category, Transaction } from '../types';

// Compara em reais, que diz mais do que uma porcentagem
function describeChange(period: string, change: number | null): string {
  if (period === 'todos') return 'Soma de tudo o que você já anotou';
  if (change === null) return 'Nada anotado no mês anterior para comparar';
  if (Math.round(change * 100) === 0) return 'Igual ao mês anterior';
  return `${formatCurrency(Math.abs(change))} ${change > 0 ? 'a mais' : 'a menos'} que no mês anterior`;
}

// Reune os indicadores financeiros mais importantes do usuario em tempo real
export const DashboardPage: React.FC = () => {
  useFinflowData();

  const [selectedPeriod, setSelectedPeriod] = useState<string>(getCurrentMonthKey());
  const [isModalOpen, setIsModalOpen] = useState(false);

  const summary = calculateSummary(selectedPeriod);
  const recentTransactions = getRecentTransactions(5);
  const catMap = new Map<string, Category>(getCategories().map((c: Category) => [c.id, c]));

  // Os dois lados do razonete dividem a mesma escala
  const biggest = Math.max(1, summary.income, summary.expense);

  return (
    <div>
      <PageHead lines={['Olá,', `${getProfile().name}.`]} lead="Veja quanto entrou, quanto saiu e quanto sobrou.">
        <select
          className="input"
          aria-label="Mês mostrado"
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
        >
          {getLastNMonths(6).map(m => (
            <option key={m.key} value={m.key}>{m.label}</option>
          ))}
          <option value="todos">Desde o começo</option>
        </select>
        <button type="button" className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          Nova transação
        </button>
      </PageHead>

      <section className="balance" aria-label="Saldo e metas">
        <div>
          <h2 className="field-label">{selectedPeriod === 'todos' ? 'Saldo' : 'Saldo do mês'}</h2>
          <p className={`balance-value money ${summary.balance < 0 ? 'is-out' : ''}`}>{formatCurrency(summary.balance)}</p>
          <p className="muted">{describeChange(selectedPeriod, summary.balanceChange)}</p>
        </div>

        <a href="#/orcamentos" className="balance-goals">
          <GoalRing percentage={summary.goalsPercent} size={76} />
          <span>
            <strong>Suas metas</strong>
            <span className="muted">Quanto já guardou</span>
          </span>
        </a>
      </section>

      <section className="tee" aria-label="Despesas e receitas do período">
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
      </section>

      <div className="split-grid is-wide-left">
        <section>
          <div className="panel-head">
            <h2 className="panel-title">Receitas e despesas</h2>
            <span className="panel-note">Últimos 6 meses</span>
          </div>
          <FlowChart data={getMonthlyCashFlow(6)} />
        </section>

        <section>
          <div className="panel-head">
            <h2 className="panel-title">Transações recentes</h2>
            <a href="#/transacoes" className="link">Ver todas</a>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="muted">Nada por aqui ainda. Toque em “Nova transação” e anote o primeiro gasto ou ganho.</p>
          ) : (
            <ul className="recent-list">
              {recentTransactions.map((t: Transaction) => {
                const isIncome = t.type === 'receita';
                return (
                  <li key={t.id}>
                    <span>
                      <strong>{t.description}</strong>
                      <span className="panel-note">
                        {formatDate(t.date, 'relative')} {catMap.get(t.categoryId)?.name}
                      </span>
                    </span>
                    <span className={`money ${isIncome ? 'is-gain' : 'is-out'}`}>
                      {isIncome ? '+' : '−'}{formatCurrency(t.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <TransactionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};
