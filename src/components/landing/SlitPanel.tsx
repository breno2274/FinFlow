// Faixa verde-agua que se abre a partir da regua conforme a pagina rola

import React, { useRef } from 'react';
import { clamp01, useScrollScene } from '../../hooks/useScrollScene';

const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

// Miniaturas dos quatro tipos de leitura que o aplicativo oferece
const TILES = [
  <><path d="M50 12v76" /><path d="M50 30H22M50 50H34M50 70H16" stroke="var(--red)" strokeWidth="7" /><path d="M50 30h36M50 50h26M50 70h30" stroke="var(--gain)" strokeWidth="7" /></>,
  <><path d="M12 80h76" /><path d="M12 62C28 62 28 30 44 30s16 22 26 22 10-28 18-28" stroke="var(--gain)" strokeWidth="3" /><path d="M12 72c18 0 18-10 34-10s22 6 42 2" stroke="var(--red)" strokeWidth="3" /></>,
  <><circle cx="50" cy="50" r="30" opacity="0.35" strokeWidth="5" /><path d="M50 20a30 30 0 1 1-28.5 20.7" stroke="var(--accent)" strokeWidth="5" /></>,
  <><path d="M12 28h76M12 28v-10M31 28v-6M50 28v-10M69 28v-6M88 28v-10M12 58h76M12 58v-10M31 58v-6M50 58v-10M69 58v-6M88 58v-10" /><path d="M12 28h52" stroke="var(--accent)" strokeWidth="6" /><path d="M12 58h70" stroke="var(--amber)" strokeWidth="6" /></>
];

export const SlitPanel: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tilesRef = useRef<HTMLUListElement>(null);

  useScrollScene(ref, (rect, viewport) => {
    const raw = clamp01(1 - rect.top / viewport);
    const open = easeInOut(clamp01((raw - 0.12) / 0.7));
    const axis = Math.max(112, window.innerWidth * 0.4 - 40);
    const left = axis * (1 - open);
    const right = (window.innerWidth - axis - 1) * (1 - open);
    if (panelRef.current) {
      panelRef.current.style.clipPath = open === 1 ? '' : `inset(0 ${right}px 0 ${left}px)`;
    }
    if (tilesRef.current) {
      tilesRef.current.style.transform = `translateY(${120 * (1 - clamp01((raw - 0.3) / 0.62))}px)`;
    }
  });

  return (
    <section className="slit" ref={ref}>
      <div className="slit-panel inverted" ref={panelRef}>
        <ul className="slit-tiles" ref={tilesRef} aria-hidden="true">
          {TILES.map((tile, i) => (
            <li key={i}>
              <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5">{tile}</svg>
            </li>
          ))}
        </ul>
        <p className="slit-text">
          Cada compra anotada vira um traço no gráfico, uma fatia do orçamento e um passo a mais ou a menos
          até a sua meta. Você só escreve o valor.
        </p>
        <h2 className="display">
          <span className="line is-left">Anotar leva</span>
          <span className="line">segundos.</span>
          <span className="line is-left">Não saber,</span>
          <span className="line is-in">o mês todo.</span>
        </h2>
      </div>
    </section>
  );
};
