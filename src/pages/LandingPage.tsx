// Pagina inicial publica com apresentacao do Finflow

import React, { useRef } from 'react';
import { PublicHeader } from '../components/landing/PublicHeader';
import { PublicFooter } from '../components/landing/PublicFooter';
import { SlitPanel } from '../components/landing/SlitPanel';
import { MonthRuler } from '../components/landing/MonthRuler';
import { EntryGlobe } from '../components/landing/EntryGlobe';
import { StartSteps } from '../components/landing/StartSteps';
import { useReveal } from '../hooks/useReveal';
import { hasSavedSession } from '../services/session';

// O que a pessoa informa fica a esquerda da regua; o que ela recebe fica a direita
const FEATURES = [
  { name: 'Transações', route: '#/transacoes', give: 'O que foi, quanto custou, quando e em qual categoria.', get: 'Uma lista fácil de pesquisar, que você também pode baixar para abrir no Excel.' },
  { name: 'Orçamentos', route: '#/orcamentos', give: 'Quanto quer gastar por mês em cada categoria.', get: 'Um aviso quando estiver perto do limite e outro se passar dele.' },
  { name: 'Metas', route: '#/orcamentos', give: 'O que quer conquistar, quanto custa e até quando.', get: 'Quanto já guardou e quanto ainda falta.' },
  { name: 'Relatórios', route: '#/relatorios', give: 'Nada além do que já anotou.', get: 'Um mês comparado com o outro e para onde o dinheiro foi.' }
];

const QUESTIONS = [
  { q: 'Quanto custa?', a: 'Nada. O Finflow é grátis, não tem anúncios e não pede cartão.' },
  { q: 'Preciso ligar com o meu banco?', a: 'Não. Você mesmo anota o que gastou e o que recebeu, e nunca informa a senha do banco.' },
  { q: 'Onde ficam os meus dados?', a: 'Na sua conta, e só você entra nela. Seu nome, seu e-mail e o que você escreve ficam embaralhados no banco de dados: quem o copiasse não conseguiria ler.' },
  { q: 'Tenho que entrar toda vez?', a: 'Não. Você entra uma vez e continua conectado naquele aparelho até escolher sair.' },
  { q: 'E se eu esquecer a senha?', a: 'Ao criar a conta você recebe um código de recuperação. Guarde bem: com ele você cria uma senha nova.' },
  { q: 'Funciona no celular?', a: 'Sim, no celular e no computador. Entre com o mesmo e-mail e senha: o que você anota em um aparece no outro.' },
  { q: 'E se eu quiser parar de usar?', a: 'Em Configurações você baixa uma planilha com as suas transações e apaga a conta. Tudo é excluído na hora.' }
];

export const LandingPage: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  const isSignedIn = hasSavedSession();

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
              {isSignedIn ? (
                <a href="#/dashboard" className="btn btn-primary">Abrir minha conta</a>
              ) : (
                <>
                  <a href="#/criar-conta" className="btn btn-primary">Criar conta grátis</a>
                  <a href="#/login" className="link">Já tenho conta</a>
                </>
              )}
            </div>
          </div>
        </section>

        <SlitPanel />

        <section className="features" id="recursos">
          <h2 className="display">
            <span className="line is-left" data-reveal="left">Você anota,</span>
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
                <a
                  href={isSignedIn ? f.route : '#/criar-conta'}
                  className="link"
                  aria-label={isSignedIn ? `Abrir ${f.name}` : `Começar a usar: ${f.name}`}
                >
                  {isSignedIn ? 'Abrir' : 'Começar'}
                </a>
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
          <a href={isSignedIn ? '#/dashboard' : '#/criar-conta'} className="btn btn-primary">
            {isSignedIn ? 'Abrir minha conta' : 'Criar conta grátis'}
          </a>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
