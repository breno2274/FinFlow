// Pagina Sobre: o que o Finflow faz e o que ele nao pede

import React, { useRef } from 'react';
import { PublicHeader } from '../components/landing/PublicHeader';
import { PublicFooter } from '../components/landing/PublicFooter';
import { useReveal } from '../hooks/useReveal';
import { hasSavedSession } from '../services/session';

const PRINCIPLES = [
  { title: 'O que você anota é só seu.', note: 'Ninguém mais entra na sua conta, e o site não rastreia o que você faz.' },
  { title: 'Usar todo dia precisa ser rápido.', note: 'Poucos campos para preencher e os atalhos sempre à mão no celular.' },
  { title: 'O gráfico tem que responder uma pergunta.', note: 'Quanto entrou, quanto saiu e no que você mais gastou.' }
];

const FEATURES = [
  { name: 'Visão geral', text: 'Quanto você tem, quanto entrou, quanto saiu e como foram os últimos 6 meses.' },
  { name: 'Transações', text: 'Tudo o que você gastou e recebeu, com data e categoria. Dá para pesquisar, filtrar e baixar uma planilha que abre no Excel.' },
  { name: 'Orçamentos', text: 'Um limite de gasto por mês para cada categoria, com aviso quando você chega a 80% e quando passa dele.' },
  { name: 'Metas', text: 'Uma viagem, uma reserva ou uma compra grande: você vê quanto já guardou e quanto falta.' },
  { name: 'Relatórios', text: 'Os últimos 3, 6 ou 12 meses lado a lado, e no que o dinheiro foi gasto.' },
  { name: 'Categorias', text: 'Já vêm prontas, e você cria outras com o nome e a cor que quiser.' },
  { name: 'Sua conta', text: 'A mesma no celular e no computador. Se perder um aparelho, você sai de todos de uma vez. E apaga tudo quando quiser.' },
  { name: 'Senha esquecida', text: 'O código de recuperação que você recebe ao criar a conta serve para escolher uma senha nova.' },
  { name: 'Para todo mundo', text: 'Funciona pelo teclado e com leitor de tela, no tema claro ou no escuro, e respeita quem prefere menos movimento.' }
];

const NOT_NEEDED = ['Mensalidade', 'Cartão de crédito', 'Senha do banco', 'Anúncios', 'Rastreadores', 'Instalação'];

export const AboutPage: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  const isSignedIn = hasSavedSession();

  return (
    <div className="public" ref={ref}>
      <PublicHeader currentRoute="#/sobre" />

      <main>
        <section className="hero is-short">
          <span className="axis" aria-hidden="true" />
          <h1 className="display hero-title">
            <span className="line is-left">Finanças</span>
            <span className="line">pessoais sem</span>
            <span className="line is-in">complicação.</span>
          </h1>
          <div className="hero-foot">
            <p className="hero-note">Sobre o Finflow</p>
            <div className="about-intro">
              <p>
                O Finflow ajuda você a saber para onde vai o seu dinheiro. Você anota o que gasta e o que recebe,
                e ele faz as contas. Foi criado por Breno dos Santos Santana.
              </p>
              <div className="hero-actions">
                <a href={isSignedIn ? '#/dashboard' : '#/criar-conta'} className="btn btn-primary">
                  {isSignedIn ? 'Abrir minha conta' : 'Criar conta grátis'}
                </a>
                <a href="#/" className="link">Voltar ao início</a>
              </div>
            </div>
          </div>
        </section>

        <section className="sheets" aria-label="Princípios do projeto">
          {PRINCIPLES.map((p, i) => (
            <article key={p.title} className="sheet" style={{ '--i': i } as React.CSSProperties}>
              <h2>{p.title}</h2>
              <p>{p.note}</p>
            </article>
          ))}
        </section>

        <section className="features">
          <h2 className="display">
            <span className="line is-left" data-reveal="left">Tudo o que</span>
            <span className="line" data-reveal="right">ele faz.</span>
          </h2>
          <div className="features-body is-simple">
            <span className="axis" data-reveal="axis" aria-hidden="true" />
            {FEATURES.map(f => (
              <article className="feature" key={f.name}>
                <span className="feature-line" data-reveal="line" aria-hidden="true" />
                <h3 className="panel-title">{f.name}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="stack">
          <h2 className="display">
            <span className="line is-left" data-reveal="left">Feito</span>
            <span className="line" data-reveal="right">sem</span>
          </h2>
          <ul>
            {NOT_NEEDED.map(item => <li key={item}>{item}</li>)}
          </ul>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
