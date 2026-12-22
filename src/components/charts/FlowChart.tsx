// Grafico nativo em SVG para acompanhar o fluxo mensal de receitas e despesas

import React, { useEffect, useId, useState } from 'react';
import { CashFlowPoint } from '../../types';
import { formatCurrency } from '../../utils/format';
import { useElementWidth } from '../../hooks/useElementWidth';
import { FlowTable } from './FlowTable';

const HEIGHT = 280;
const TOP = 14;
const BOTTOM = 34;
const SIDE = 18;

interface Point {
  x: number;
  y: number;
}

// Gera uma curva Bezier continua unindo os pontos
function smoothPath(points: Point[]): string {
  return points.reduce((path, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const middle = (prev.x + p.x) / 2;
    return `${path} C ${middle} ${prev.y}, ${middle} ${p.y}, ${p.x} ${p.y}`;
  }, '');
}

interface FlowChartProps {
  data: CashFlowPoint[];
  monthKey: string;
}

// O marcador comeca no mes filtrado na tela e os valores aparecem escritos acima do grafico
export const FlowChart: React.FC<FlowChartProps> = ({ data, monthKey }) => {
  const gradientId = useId();
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [selected, setSelected] = useState<number | null>(null);

  // Trocar o periodo da tela leva o marcador junto
  useEffect(() => setSelected(null), [monthKey]);

  const filtered = data.findIndex(d => d.monthKey === monthKey);
  const index = Math.min(selected ?? (filtered >= 0 ? filtered : data.length - 1), data.length - 1);
  const current = data[index];
  const maxVal = Math.max(1000, ...data.map(d => Math.max(d.income, d.expense)));
  const base = HEIGHT - BOTTOM;
  const step = (width - SIDE * 2) / Math.max(1, data.length - 1);
  const place = (value: number, i: number): Point => ({
    x: SIDE + i * step,
    y: base - (value / maxVal) * (base - TOP)
  });

  const income = data.map((d, i) => place(d.income, i));
  const expense = data.map((d, i) => place(d.expense, i));

  // Quatro riscos curtos entre um mes e outro, como numa regua
  const ticks = Array.from({ length: (data.length - 1) * 4 + 1 }, (_, i) => i);

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setSelected(Math.min(data.length - 1, Math.max(0, Math.round((x - SIDE) / step))));
  };

  const handleKey = (e: React.KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setSelected(Math.min(data.length - 1, Math.max(0, index + move)));
  };

  return (
    <div>
      <dl className="chart-readout">
        <div className="no-key"><dt>Mês</dt><dd>{current.label}</dd></div>
        <div style={{ '--key': 'var(--gain)' } as React.CSSProperties}>
          <dt>Receitas</dt><dd className="money">{formatCurrency(current.income)}</dd>
        </div>
        <div style={{ '--key': 'var(--red)' } as React.CSSProperties}>
          <dt>Despesas</dt><dd className="money">{formatCurrency(current.expense)}</dd>
        </div>
      </dl>

      <div
        className="chart"
        ref={ref}
        style={{ height: HEIGHT }}
        role="slider"
        tabIndex={0}
        aria-label="Mês em destaque no gráfico"
        aria-valuemin={1}
        aria-valuemax={data.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${current.label}: receitas ${formatCurrency(current.income)}, despesas ${formatCurrency(current.expense)}`}
        onKeyDown={handleKey}
      >
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            aria-hidden="true"
            style={{ touchAction: 'pan-y' }}
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
          >
            <rect width={width} height={HEIGHT} fill="transparent" />
            <line x1={SIDE} x2={width - SIDE} y1={base} y2={base} stroke="var(--ink)" />
            {ticks.map(i => (
              <line
                key={i}
                x1={SIDE + (i * step) / 4}
                x2={SIDE + (i * step) / 4}
                y1={base}
                y2={base - (i % 4 === 0 ? 12 : 5)}
                stroke="var(--ink)"
              />
            ))}

            <line
              x1={0}
              x2={0}
              y1={0}
              y2={base}
              stroke="var(--accent)"
              strokeWidth="2"
              style={{ transform: `translateX(${income[index].x}px)`, transition: 'transform 0.25s var(--ease-land)' }}
            />

            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--gain)" stopOpacity="0.24" />
                <stop offset="100%" stopColor="var(--gain)" stopOpacity="0" />
              </linearGradient>
            </defs>

            <g className="chart-reveal" fill="none">
              <path d={`${smoothPath(income)} V ${base} H ${SIDE} Z`} fill={`url(#${gradientId})`} />
              <path d={smoothPath(expense)} stroke="var(--red)" strokeWidth="2.5" />
              <path d={smoothPath(income)} stroke="var(--gain)" strokeWidth="2.5" />
            </g>

            <circle cx={income[index].x} cy={income[index].y} r="5" fill="var(--gain)" stroke="var(--surface)" strokeWidth="2" />
            <circle cx={expense[index].x} cy={expense[index].y} r="5" fill="var(--red)" stroke="var(--surface)" strokeWidth="2" />

            {data.map((d, i) => (
              <text
                key={d.monthKey}
                x={income[i].x}
                y={HEIGHT - 10}
                textAnchor="middle"
                className={i === index ? 'is-on' : undefined}
              >
                {d.short}
              </text>
            ))}
          </svg>
        )}
      </div>

      <FlowTable data={data} caption="Receitas e despesas por mês" />
    </div>
  );
};
