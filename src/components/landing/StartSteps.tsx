// Tres passos iniciais: cada anel se completa com a rolagem e o quadro muda de cor

import React, { useRef, useState } from 'react';
import { clamp01, pinnedProgress, useScrollScene } from '../../hooks/useScrollScene';

const STEPS = [
  { title: 'Crie sua conta', text: 'Só nome, e-mail e senha. As categorias mais comuns já vêm prontas.' },
  { title: 'Anote o primeiro gasto', text: 'O que foi, quanto custou e quando. Leva alguns segundos.' },
  { title: 'Acompanhe o mês', text: 'O Finflow soma tudo e mostra o que entrou, o que saiu e o que sobrou.' }
];

export const StartSteps: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const arcRefs = useRef<Array<SVGCircleElement | null>>([]);
  const [done, setDone] = useState(STEPS.length);

  useScrollScene(ref, (rect, viewport) => {
    const p = pinnedProgress(rect, viewport);
    arcRefs.current.forEach((arc, i) => {
      if (arc) arc.style.strokeDashoffset = String(1 - clamp01(p * STEPS.length - i));
    });
    setDone(Math.floor(p * STEPS.length + 0.04));
  });

  return (
    <section className="steps scene" ref={ref} aria-labelledby="steps-title">
      <div className="scene-stage">
        <h2 className="display" id="steps-title">
          <span className="line is-left">Começar</span>
          <span className="line">cabe em</span>
          <span className="line">três passos.</span>
        </h2>
        <ol className="steps-list">
          {STEPS.map((step, i) => (
            <li key={step.title} className={i < done ? 'inverted' : ''}>
              <svg viewBox="0 0 40 40" fill="none" strokeWidth="2.5" aria-hidden="true">
                <circle cx="20" cy="20" r="18" stroke="currentColor" opacity="0.3" />
                <circle
                  ref={el => { arcRefs.current[i] = el; }}
                  cx="20"
                  cy="20"
                  r="18"
                  pathLength={1}
                  stroke="var(--accent)"
                  strokeDasharray="1"
                />
              </svg>
              <h3 className="panel-title">{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
