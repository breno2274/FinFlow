# Finflow — Seu Controle Financeiro

> Controle financeiro pessoal com conta própria ou demonstração sem cadastro. Site em React e TypeScript, servidor em C# e PostgreSQL, com foco em segurança, acessibilidade e documentação.

**Autor:** Breno dos Santos Santana

**No ar:** https://finflow.breno227464.workers.dev

---

## Demonstração Visual da Aplicação

<div align="center">
  <img src="./docs/screenshots/dashboard.png" alt="Painel Geral do Finflow — Dashboard Executivo" width="100%" />
  <p><i>Saldo do mês em destaque, despesas e receitas dos dois lados da régua e o fluxo dos últimos seis meses.</i></p>
</div>

### Galeria de Recursos e Experiência do Usuário

<div align="center">
  <br />
  <h4>Orçamentos por Categoria e Metas de Economia</h4>
  <img src="./docs/screenshots/orcamentos.png" alt="Orçamentos e Metas — Finflow" width="90%" />
  <p><i>Cada limite é medido em uma escala graduada; as metas avançam em anéis de progresso.</i></p>

  <br />
  <h4>Relatórios Analíticos e Tendências</h4>
  <img src="./docs/screenshots/relatorios.png" alt="Relatórios Financeiros com Gráficos SVG" width="90%" />
  <p><i>Comparativo mensal com barras que saem do mesmo eixo, desenhado em SVG sem bibliotecas.</i></p>

  <br />
  <h4>Tema Escuro (Dark Mode) e Adaptação Fluida para Celulares</h4>
  <div style="display: flex; justify-content: center; gap: 16px; flex-wrap: wrap;">
    <img src="./docs/screenshots/dashboard-dark.png" alt="Modo Escuro — Finflow" width="58%" />
    <img src="./docs/screenshots/mobile.png" alt="Visualização Mobile — Finflow" width="28%" />
  </div>
  <p><i>No celular a navegação vai para uma barra inferior, com menu de tela cheia para o restante.</i></p>
</div>

---

## 1. Visão Geral e Proposta de Valor

O **Finflow** nasceu da necessidade de transformar a complexidade da gestão financeira diária em uma experiência visual acolhedora, clara e rápida. 

A identidade visual usa a **paleta da primeira versão** (verde-água `#76B8B2`, menta `#DDF3EE`, verde `#329B76` para receitas e coral `#D96868` para despesas), com a tipografia Host Grotesk em corpo grande. A tela se organiza em volta de uma régua vertical, que retoma o razonete da contabilidade: o que sai fica à esquerda, o que entra fica à direita. As regras completas estão em [`docs/ux-ui.md`](docs/ux-ui.md).

---

## 2. Funcionalidades Implementadas

- **Landing Page Institucional (Tela 01):** Apresentação do produto com cenas ligadas à rolagem (régua do mês, esfera de lançamentos e passos iniciais), perguntas frequentes e acesso direto ao painel. Com movimento reduzido no sistema, tudo aparece parado e completo.
- **Painel Executivo / Dashboard (Tela 03):** 
  - Saldo do período em destaque, com despesas e receitas comparadas na mesma escala e o avanço geral das metas.
  - Gráfico nativo em SVG do fluxo dos últimos 6 meses, com marcador que responde ao mouse, ao toque e às setas do teclado.
  - Listagem de transações recentes com data relativa ("Hoje", "Ontem", "12 out.") e valores formatados em moeda brasileira (`R$`).
  - Seletor dinâmico de período e botão de acesso rápido para novo lançamento.
- **Registro de Transações (Tela 05):** Modal acessível com alternância entre Receita e Despesa, validação em tempo real de campos obrigatórios, seleção dinâmica de categorias e campo de notas contextuais.
- **Lista Completa de Transações (Tela 04):**
  - Busca por texto em tempo real (descrição e nome da categoria).
  - Filtros multifatoriais por período (mês), tipo (receitas/despesas) e categoria.
  - Tabela com ações de edição e exclusão com diálogo de confirmação.
  - Paginação de dados e adaptação para cartões em celulares.
  - Exportação instantânea de extrato financeiro para planilhas em formato `.csv`.
- **Orçamentos e Metas (Tela 06):**
  - Definição e edição de tetos de gastos mensais por categoria com barras de utilização e alertas automáticos de atenção (>=80%) e limite excedido (>100%).
  - Metas de economia com anéis circulares percentuais (`goal-ring`), cálculo de valor restante e modal para registrar novos aportes e editar objetivos.
- **Relatórios Analíticos (Tela 07):** Gráfico comparativo de barras mensal em SVG (Receitas vs Despesas) e distribuição percentual proporcional de despesas por categoria.
- **Gestão de Categorias (Tela 08):** Cadastro, edição, escolha de paleta de cores e proteção de integridade referencial: impede a exclusão de categorias que possuem lançamentos.
- **Contas (Tela 02):** Cadastro, entrada, saída, troca de senha, saída de todos os aparelhos e exclusão completa. Senhas que já vazaram em outros sites são recusadas.
- **Demonstração:** Abre sem cadastro, com exemplos do mês atual, e fica só no navegador. No cadastro dá para levar para a conta o que foi lançado nela.
- **Configurações (Tela 09):** Nome, tema claro ou escuro, backup em `.json`, extrato em `.csv`, restauração com conferência do arquivo e limpeza dos registros.
- **Responsividade e Estados de Interface (Tela 10):** Barra de atalhos inferior e menu de tela cheia em telas móveis (até 768px), janelas que sobem da base no celular e estados vazios com a próxima ação indicada.

---

## 3. Segurança

- **Isolamento:** cada pessoa só alcança os próprios dados, por filtro no código e por regra no próprio banco (RLS).
- **Sigilo:** nome, e-mail, descrições e observações são gravados cifrados (AES-256-GCM); senhas passam por PBKDF2.
- **Sessão:** cookie que o código do site não lê e que pode ser encerrado de longe.
- **Entrada única:** o servidor só aceita pedidos que passaram pela borda no Cloudflare, com limites de tamanho e de ritmo.
- **Sem rastreadores** e sem arquivos de terceiros.

As ameaças consideradas, com o teste que cobre cada uma, estão em [`docs/seguranca/ameacas.md`](docs/seguranca/ameacas.md).

---

## 4. Tecnologias

| Parte | Tecnologias |
|---|---|
| Site | React 18, TypeScript estrito, Vite, CSS puro com tokens, gráficos em SVG próprios |
| Borda | Cloudflare Workers |
| Servidor | C#, ASP.NET Core 10, Entity Framework Core |
| Banco | PostgreSQL com isolamento por linha |
| Testes | Vitest no site e na borda; xUnit no servidor, contra um PostgreSQL de verdade |

---

## 5. Estrutura

```text
finflow/
├── src/        Site em React: pages, components, services, hooks, utils e css
├── edge/       Borda no Cloudflare: confere e repassa /api
├── server/     Servidor em C#: Domain, Data, Api, ferramentas e testes
├── public/     Fonte, imagens e cabeçalhos de segurança do site
├── pages/      Aviso de mudança no endereço antigo (GitHub Pages)
├── scripts/    Ambiente local, verificação, publicação e cópia do banco
├── docs/       Requisitos, arquitetura, dados, decisões, segurança e diagramas
└── tests/      Roteiro de testes manuais
```

A explicação de cada parte está em [`docs/arquitetura.md`](docs/arquitetura.md).

---

## 6. Como executar

Precisa do **Node.js 22** ou mais novo. Para usar contas também precisa do **SDK do .NET 10**; o banco vem junto com as dependências.

No Windows, dê dois cliques em `iniciar.bat`. Ou, no terminal:

```bash
npm install
npm run dev
```

O site abre em `http://localhost:5173`.

| Comando | O que faz |
|---|---|
| `npm run dev` | Site, servidor e banco nesta máquina |
| `npm run dev:site` | Só o site, com a demonstração |
| `npm run dev:borda` | Tudo como no ar: site compilado atrás da borda |
| `npm run testar` | Testes do site e da borda |
| `npm run testar:servidor` | Testes do servidor |
| `npm run verificar` | Tipos, testes, build, dependências vulneráveis e segredos |

Para publicar, veja [`docs/backend/publicacao.md`](docs/backend/publicacao.md).

---

## 7. Histórico Recente de Alterações

- **23/12/2026:** Contas de verdade: servidor em C#, PostgreSQL e borda no Cloudflare. A demonstração continua sem cadastro e passou a acompanhar o mês atual. Backup aceita arquivos de versões antigas, e o CSV não executa fórmulas escondidas em descrições. Removido o código anterior ao React.
- **22/12/2026:** Novo visual em todas as telas na branch `redesign-visual`: régua vertical como eixo, paleta da primeira versão do projeto, Host Grotesk servida pelo próprio site e página inicial com cenas de rolagem. Regras de negócio, formato dos dados salvos, CSV e backup não mudaram.
- **09/11/2026:** Adicionado o workflow de deploy em `.github/workflows/deploy.yml` para publicação automática da build Vite no GitHub Pages e concluído o merge da branch `refactor-estrutura` na `main`.
- **01/11/2026:** Migração da arquitetura para React com TypeScript e Vite na branch `refactor-estrutura`, modularizando todas as telas em componentes dedicados, reduzindo o arquivo `index.html` de mais de 1.100 linhas para 25 linhas, adicionando suporte à exportação de extrato em `.csv` e edição direta de orçamentos e metas, mantendo 100% da identidade visual, estilos e persistência local intactos.

---

## 8. Contato e Conexão Profissional

Projeto idealizado e desenvolvido por **Breno dos Santos Santana**:

- **LinkedIn:** [https://www.linkedin.com/in/breno-dos-santos-santana-2723a4213](https://www.linkedin.com/in/breno-dos-santos-santana-2723a4213)

---

*Finflow &copy; 2026 — Desenvolvido com carinho e precisão técnica para avaliação em vagas de estágio e júnior.*
