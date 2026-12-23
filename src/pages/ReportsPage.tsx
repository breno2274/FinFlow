// Totais do periodo, meses lado a lado e despesas por categoria

import React, { useState } from 'react';
import { getMonthlyCashFlow, getCategoryExpenseDistribution, getReportKPIs } from '../services/reportService';
import { formatCurrency, formatPercent } from '../utils/format';
import { displayColor } from '../utils/colors';
import { BarChart } from '../components/charts/BarChart';
import { PageHead } from '../components/layout/PageHead';
import { Scale } from '../components/common/Scale';
import { useFinflowData } from '../hooks/useFinflowData';
import { CategoryDistribution } from '../types';

// Exibe painel analitico consolidando os ultimos 3, 6 ou 12 meses
export const ReportsPage: React.FC = () => {
  useFinflowData();

  const [periodMonths, setPeriodMonths] = useState<number>(6);

  const kpis = getReportKPIs(periodMonths);
  const flowData = getMonthlyCashFlow(periodMonths);
  const categoriesDist = getCategoryExpenseDistribution(periodMonths);

  return (
    <div>
      <PageHead lines={['Seus', 'relatórios']} lead="Compare os meses e veja para onde o dinheiro foi.">
        <select
          className="input"
          aria-label="Período do relatório"
          value={periodMonths}
          onChange={(e) => setPeriodMonths(Number(e.target.value))}
        >
          <option value={3}>Últimos 3 meses</option>
          <option value={6}>Últimos 6 meses</option>
          <option value={12}>Últimos 12 meses</option>
        </select>
      </PageHead>

      <section className="kpis" aria-label="Totais do período">
        <div>
          <h2 className="field-label">Receitas</h2>
          <p className="tee-value money is-gain">{formatCurrency(kpis.totalIncome)}</p>
          <p className="panel-note">Tudo o que entrou</p>
        </div>
        <div>
          <h2 className="field-label">Despesas</h2>
          <p className="tee-value money is-out">{formatCurrency(kpis.totalExpense)}</p>
          <p className="panel-note">Tudo o que saiu</p>
        </div>
        <div className="inverted">
          <h2 className="field-label">Saldo do período</h2>
          <p className="tee-value money">{formatCurrency(kpis.netSavings)}</p>
          <p className="panel-note">{kpis.netSavings >= 0 ? 'Sobrou no período' : 'Faltou no período'}</p>
        </div>
      </section>

      <div className="split-grid">
        <section>
          <div className="panel-head">
            <h2 className="panel-title">Receitas e despesas</h2>
            <span className="panel-note">Mês a mês, em reais</span>
          </div>
          <BarChart data={flowData} />
        </section>

        <section>
          <div className="panel-head">
            <h2 className="panel-title">Para onde foi o dinheiro</h2>
            <span className="panel-note">Despesas por categoria</span>
          </div>
          {categoriesDist.length === 0 ? (
            <p className="muted">Nenhuma despesa anotada nesses meses.</p>
          ) : (
            <ul className="distribution">
              {categoriesDist.map((cat: CategoryDistribution) => (
                <li key={cat.categoryId}>
                  <div className="distribution-line">
                    <span className="category-name">
                      <span className="category-dot" style={{ backgroundColor: displayColor(cat.color) }} />
                      <strong>{cat.categoryName}</strong>
                    </span>
                    <span className="money">
                      {formatCurrency(cat.amount)} <span className="muted">{formatPercent(cat.percentage)}</span>
                    </span>
                  </div>
                  <Scale percentage={cat.percentage} label={`${cat.categoryName} no total de despesas`} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
