// Esfera de lancamentos de exemplo que gira com a rolagem enquanto o titulo se abre

import React, { useRef } from 'react';
import { clamp01, pinnedProgress, useScrollScene } from '../../hooks/useScrollScene';

// Cada faixa da esfera tem uma latitude e seus lancamentos distribuidos em volta
const BANDS = [
  { lat: 48, items: ['Padaria −18', 'Salário +4.500', 'Farmácia −62', 'Ônibus −9', 'Cinema −48'] },
  { lat: 16, items: ['Mercado −185', 'Internet −99', 'Bônus +700', 'Feira −146', 'Luz −120', 'Livro −54', 'Freela +850', 'Café −12'] },
  { lat: -16, items: ['Aluguel −1.200', 'Presente −90', 'Reembolso +75', 'Academia −89', 'Dentista −210', 'Streaming −39', 'Venda +320', 'Almoço −32'] },
  { lat: -48, items: ['Gasolina −200', 'Rendimento +41', 'Celular −55', 'Curso −130', 'Férias +1.600'] }
];

const easeOut = (t: number): number => 1 - (1 - t) ** 2;
const easeInOut = (t: number): number => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

export const EntryGlobe: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const globeRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLSpanElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);

  useScrollScene(ref, (rect, viewport) => {
    const p = pinnedProgress(rect, viewport);
    const lift = viewport * 0.8 * (1 - easeOut(clamp01(p / 0.5)));
    const closed = 1 - easeInOut(clamp01((p - 0.1) / 0.42));
    if (globeRef.current) {
      globeRef.current.style.transform = `translateY(${lift}px) rotateY(${-300 * (1 - p)}deg) rotateX(${20 * (1 - p)}deg)`;
    }

    // A legenda espera a esfera subir para nao ficar por cima dela
    if (noteRef.current) noteRef.current.style.opacity = String(clamp01((p - 0.42) / 0.1));

    // As metades partem juntas do centro e terminam nas bordas
    [leftRef.current, rightRef.current].forEach((half, i) => {
      const box = half?.offsetParent as HTMLElement | null;
      if (!half || !box) return;
      const side = i === 0 ? -1 : 1;
      if (window.innerWidth > 768) {
        const target = box.clientWidth / 2 + side * (half.offsetWidth / 2 + 14);
        half.style.transform = `translate(${(target - half.offsetLeft - half.offsetWidth / 2) * closed}px, -50%)`;
      } else {
        const x = box.clientWidth / 2 - half.offsetLeft - half.offsetWidth / 2;
        const y = box.clientHeight / 2 + side * (half.offsetHeight / 2) - half.offsetTop - half.offsetHeight / 2;
        half.style.transform = `translate(${x * closed}px, ${y * closed}px)`;
      }
    });
  });

  return (
    <section className="globe scene" ref={ref} aria-labelledby="globe-title">
      <div className="scene-stage globe-stage">
        <h2 id="globe-title" className="globe-title">
          <span ref={leftRef} className="globe-half">Tudo</span>{' '}
          <span ref={rightRef} className="globe-half is-end">no lugar</span>
        </h2>
        <div className="globe-ball" ref={globeRef} aria-hidden="true">
          {BANDS.flatMap(band => band.items.map((item, i) => {
            const cut = item.lastIndexOf(' ');
            const isIncome = item[cut + 1] === '+';
            const lon = (360 / band.items.length) * i + band.lat;
            return (
              <div
                key={item}
                className={`globe-card ${i % 2 ? 'is-mist' : ''}`}
                style={{ '--lon': `${lon}deg`, '--lat': `${band.lat}deg` } as React.CSSProperties}
              >
                <span>{item.slice(0, cut)}</span>
                <strong className={isIncome ? 'is-gain' : 'is-out'}>{item.slice(cut + 1)}</strong>
              </div>
            );
          }))}
        </div>
        <p className="globe-note" ref={noteRef}>Vinte e seis lançamentos de exemplo, cada um na sua categoria.</p>
      </div>
    </section>
  );
};
