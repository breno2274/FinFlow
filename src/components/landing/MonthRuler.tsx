// Regua de um mes percorrida pela rolagem, com uma tarefa por semana

import React, { useRef, useState } from 'react';
import { pinnedProgress, useScrollScene } from '../../hooks/useScrollScene';

const WEEKS = [
  { day: 'Dia 1', title: 'O salário entra', text: 'Anote quanto recebeu e escolha quanto quer gastar em cada categoria.' },
  { day: 'Dia 8', title: 'As contas saem', text: 'Anote moradia, mercado e transporte. O saldo se ajusta na hora.' },
  { day: 'Dia 15', title: 'O aviso chega', text: 'Quando uma categoria chega a 80% do limite, o Finflow mostra.' },
  { day: 'Dia 22', title: 'A meta avança', text: 'Guarde o que sobrou e veja quanto falta para chegar lá.' }
];

export const MonthRuler: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const [reached, setReached] = useState(WEEKS.length);

  // No celular a mesma regua corre na vertical
  useScrollScene(ref, (rect, viewport) => {
    const p = pinnedProgress(rect, viewport);
    const board = boardRef.current;
    if (!board || !fillRef.current || !markerRef.current) return;
    const isVertical = window.innerWidth <= 768;
    fillRef.current.style.transform = isVertical ? `scaleY(${p})` : `scaleX(${p})`;
    markerRef.current.style.transform = isVertical
      ? `translateY(${p * board.clientHeight}px)`
      : `translateX(${p * board.clientWidth}px)`;
    setReached(Math.min(WEEKS.length, Math.floor(p * WEEKS.length + 0.98)));
  });

  return (
    <section className="month scene" ref={ref} aria-labelledby="month-title">
      <div className="scene-stage">
        <h2 className="display" id="month-title">
          <span className="line is-left">Um mês</span>
          <span className="line">no Finflow</span>
        </h2>
        <div className="month-board" ref={boardRef}>
          <div className="month-scale" aria-hidden="true">
            <span className="month-fill" ref={fillRef} />
          </div>
          <span className="month-marker" ref={markerRef} aria-hidden="true" />
          <ol className="month-weeks">
            {WEEKS.map((week, i) => (
              <li key={week.day} className={i < reached ? 'is-on' : ''}>
                <span className="month-day">{week.day}</span>
                <h3 className="panel-title">{week.title}</h3>
                <p>{week.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};
