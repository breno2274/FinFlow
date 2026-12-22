// Comparativo mensal em SVG: despesas saem para a esquerda da regua e receitas para a direita

import React from 'react';
import { CashFlowPoint } from '../../types';
import { useElementWidth } from '../../hooks/useElementWidth';
import { FlowTable } from './FlowTable';

const ROW = 40;
const HEAD = 28;
const MONTH_COL = 44;

const compact = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

// Os dois lados usam a mesma escala, entao os comprimentos podem ser comparados diretamente
export const BarChart: React.FC<{ data: CashFlowPoint[] }> = ({ data }) => {
  const [ref, width] = useElementWidth<HTMLDivElement>();

  const height = HEAD + data.length * ROW;
  const axis = MONTH_COL + (width - MONTH_COL) / 2;
  const maxVal = Math.max(1, ...data.map(d => Math.max(d.income, d.expense)));
  // Espaco para o maior valor escrito caber ao lado da barra
  const valueRoom = Math.max(66, compact.format(maxVal).length * 7 + 14);
  const reach = Math.max(12, (width - MONTH_COL) / 2 - valueRoom);
  const size = (value: number) => (value / maxVal) * reach;

  return (
    <div>
      <div className="chart" ref={ref} style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true">
            <text x={axis - 12} y={12} textAnchor="end">Despesas</text>
            <text x={axis + 12} y={12}>Receitas</text>

            {data.map((d, i) => {
              const y = HEAD + i * ROW;
              const middle = y + ROW / 2;
              return (
                <g key={d.monthKey}>
                  <line x1={0} x2={width} y1={y} y2={y} stroke="var(--line)" />
                  <text x={0} y={middle + 4} className="is-on">{d.short}</text>
                  <rect
                    className="bar bar-out"
                    x={axis - size(d.expense)}
                    y={middle - 7}
                    width={size(d.expense)}
                    height={14}
                    fill="var(--red)"
                  />
                  <rect
                    className="bar bar-in"
                    x={axis}
                    y={middle - 7}
                    width={size(d.income)}
                    height={14}
                    fill="var(--gain)"
                  />
                  <text x={axis - size(d.expense) - 10} y={middle + 4} textAnchor="end">{compact.format(d.expense)}</text>
                  <text x={axis + size(d.income) + 10} y={middle + 4}>{compact.format(d.income)}</text>
                </g>
              );
            })}

            <line x1={axis} x2={axis} y1={0} y2={height} stroke="var(--ink)" />
          </svg>
        )}
      </div>

      <FlowTable data={data} caption="Comparativo mensal de receitas e despesas" />
    </div>
  );
};
