// Versao em tabela dos graficos mensais para quem usa leitor de tela

import React from 'react';
import { CashFlowPoint } from '../../types';
import { formatCurrency } from '../../utils/format';

export const FlowTable: React.FC<{ data: CashFlowPoint[]; caption: string }> = ({ data, caption }) => (
  <div className="sr-only">
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr><th scope="col">Mês</th><th scope="col">Receitas</th><th scope="col">Despesas</th></tr>
      </thead>
      <tbody>
        {data.map(d => (
          <tr key={d.monthKey}>
            <th scope="row">{d.label}</th>
            <td>{formatCurrency(d.income)}</td>
            <td>{formatCurrency(d.expense)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
