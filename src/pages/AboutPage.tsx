// Pagina institucional Sobre com detalhamento das funcionalidades e tecnologia

import React, { useRef } from 'react';
import { PublicHeader } from '../components/landing/PublicHeader';
import { PublicFooter } from '../components/landing/PublicFooter';
import { useReveal } from '../hooks/useReveal';

const PRINCIPLES = [
  { title: 'Seus lançamentos são só seus.', note: 'Textos cifrados no banco, nenhum rastreador e backup em JSON quando você quiser.' },
  { title: 'Usar todo dia precisa ser rápido.', note: 'Busca em tempo real, formulários curtos e atalhos no celular.' },
  { title: 'O gráfico tem que responder uma pergunta.', note: 'Quanto entrou, quanto saiu e em qual categoria.' }
];

const FEATURES = [
  { name: 'Painel', text: 'Saldo, receitas, despesas e metas do período, com o fluxo dos últimos 6 meses em um gráfico SVG.' },
  { name: 'Transações', text: 'Receitas e despesas com data, categoria e observações. Busca por texto, filtros, paginação e extrato em CSV.' },
  { name: 'Orçamentos', text: 'Limites mensais por categoria, com aviso aos 80% e destaque quando passam de 100%.' },
  { name: 'Metas', text: 'Viagens, reserva de emergência ou uma compra grande, com prazo, anel de progresso e aportes.' },
  { name: 'Relatórios', text: 'Comparativo mensal e distribuição de despesas por categoria em 3, 6 ou 12 meses.' },
  { name: 'Categorias', text: 'Nomes e cores à sua escolha. Uma categoria com lançamentos não pode ser apagada por engano.' },
  { name: 'Conta', text: 'Os mesmos lançamentos no celular e no computador. Senha protegida, sessão que você encerra de longe e exclusão completa.' },
  { name: 'Backup', text: 'Cópia completa em JSON com validação na volta, e extrato pronto para planilhas.' },
  { name: 'Acessibilidade', text: 'Uso completo pelo teclado, temas claro e escuro e respeito a quem prefere menos movimento.' }
];

const STACK = ['React 18', 'TypeScript estrito', 'Vite', 'CSS puro com tokens', 'Gráficos em SVG', 'C# e ASP.NET Core', 'PostgreSQL', 'Cloudflare Workers'];

export const AboutPage: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);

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
                O Finflow reúne movimentações, orçamentos e metas em um aplicativo web, com conta para usar em
                qualquer aparelho. Foi criado por Breno dos Santos Santana.
              </p>
              <div className="hero-actions">
                <a href="#/dashboard" className="btn btn-primary">Explorar o painel</a>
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
            <span className="line" data-reveal="right">com</span>
          </h2>
          <ul>
            {STACK.map(item => <li key={item}>{item}</li>)}
          </ul>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
