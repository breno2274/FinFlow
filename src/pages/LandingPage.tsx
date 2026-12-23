// Pagina inicial publica com apresentacao do Finflow

import React, { useRef } from 'react';
import { PublicHeader } from '../components/landing/PublicHeader';
import { PublicFooter } from '../components/landing/PublicFooter';
import { SlitPanel } from '../components/landing/SlitPanel';
import { MonthRuler } from '../components/landing/MonthRuler';
import { EntryGlobe } from '../components/landing/EntryGlobe';
import { StartSteps } from '../components/landing/StartSteps';
import { useReveal } from '../hooks/useReveal';

// O que a pessoa informa fica a esquerda da regua; o que ela recebe fica a direita
const FEATURES = [
  { name: 'Transações', route: '#/transacoes', give: 'Descrição, valor, data e categoria.', get: 'Extrato com busca, filtros e exportação em CSV para o Excel.' },
  { name: 'Orçamentos', route: '#/orcamentos', give: 'Um limite mensal por categoria.', get: 'Escala de consumo com aviso aos 80% e destaque quando o limite estoura.' },
  { name: 'Metas', route: '#/orcamentos', give: 'Um objetivo, um valor e um prazo.', get: 'Anel de progresso que avança a cada aporte.' },
  { name: 'Relatórios', route: '#/relatorios', give: 'Nada além do que já lançou.', get: 'Comparativo mês a mês e a parte de cada categoria nos gastos.' }
];

const QUESTIONS = [
  { q: 'Onde ficam os meus dados?', a: 'Na sua conta, em um banco de dados. Nome, e-mail, descrições e observações são gravados cifrados, e cada pessoa só alcança o que é dela.' },
  { q: 'Preciso criar conta?', a: 'Para experimentar, não. A demonstração abre na hora e fica só neste navegador. A conta serve para guardar os seus lançamentos.' },
  { q: 'Consigo usar em mais de um aparelho?', a: 'Sim. Entre com o mesmo e-mail e senha no celular e no computador: os lançamentos são os mesmos.' },
  { q: 'E se eu quiser sair?', a: 'Em Configurações você baixa tudo em JSON ou CSV e pode apagar a conta. Os dados são excluídos na hora.' },
  { q: 'Funciona no celular?', a: 'Sim. As telas se reorganizam e os atalhos ficam na parte de baixo, perto do polegar.' }
];

export const LandingPage: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);

  return (
    <div className="public" ref={ref}>
      <PublicHeader currentRoute="#/" />

      <main>
        <section className="hero">
          <span className="axis" aria-hidden="true" />
          <p className="hero-note">Receitas, despesas e metas<br />em um painel só</p>
          <h1 className="display hero-title">
            <span className="line">Seu controle</span>
            <span className="line">financeiro.</span>
          </h1>
          <p className="display hero-sub">
            <span className="line is-left">O que entra,</span>
            <span className="line">o que sai</span>
            <span className="line is-in">e o que fica.</span>
          </p>
          <div className="hero-foot">
            <div className="hero-balance" aria-hidden="true"><span /><span /></div>
            <div className="hero-actions">
              <a href="#/criar-conta" className="btn btn-primary">Começar agora</a>
              <a href="#/dashboard" className="link">Ver demonstração</a>
            </div>
          </div>
        </section>

        <SlitPanel />

        <section className="features" id="recursos">
          <h2 className="display">
            <span className="line is-left" data-reveal="left">Você lança,</span>
            <span className="line" data-reveal="right">ele organiza.</span>
          </h2>
          <div className="features-body">
            <span className="axis" data-reveal="axis" aria-hidden="true" />
            <div className="feature is-head" aria-hidden="true">
              <span>Tela</span><span>Você informa</span><span>Você recebe</span><span />
            </div>
            {FEATURES.map(f => (
              <article className="feature" key={f.name}>
                <span className="feature-line" data-reveal="line" aria-hidden="true" />
                <h3 className="panel-title">{f.name}</h3>
                <p><span className="sr-only">Você informa: </span>{f.give}</p>
                <p><span className="sr-only">Você recebe: </span>{f.get}</p>
                <a href={f.route} className="link" aria-label={`Abrir ${f.name}`}>Abrir</a>
              </article>
            ))}
          </div>
        </section>

        <MonthRuler />
        <EntryGlobe />
        <StartSteps />

        <section className="principle">
          <h2 className="display">
            <span className="line is-left" data-reveal="left">Quem sabe</span>
            <span className="line" data-reveal="right">para onde vai</span>
            <span className="line is-left" data-reveal="left">o dinheiro</span>
            <span className="line is-in is-light" data-reveal="weigh">escolhe melhor.</span>
          </h2>
        </section>

        <section className="faq">
          <h2 className="display">
            <span className="line is-left" data-reveal="left">Perguntas</span>
            <span className="line" data-reveal="right">de quem chega.</span>
          </h2>
          <div className="faq-list">
            {QUESTIONS.map(item => (
              <details key={item.q}>
                <summary><span className="panel-title">{item.q}</span><i aria-hidden="true" /></summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="closing">
          <a href="#/dashboard" className="btn btn-primary">Abrir o painel</a>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
