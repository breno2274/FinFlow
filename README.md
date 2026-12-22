# Finflow — Seu Controle Financeiro

> Uma aplicação web moderna, leve e intuitiva de controle financeiro pessoal, desenvolvida com foco em engenharia de software front-end, design system consistente, acessibilidade e documentação técnica completa.

**Autor:** Breno dos Santos Santana  
  
**Demonstração Online:** Compatível com GitHub Pages (100% estático, sem necessidade de servidor backend).
**link no github pages:** https://breno2274.github.io/FinFlow/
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

A identidade visual usa o **verde-água e a menta** da marca (`#76B8B2` e `#DDF3EE`), verde para receitas e coral para despesas, com a tipografia Host Grotesk. Receitas e despesas são comparadas dos dois lados de uma régua vertical, que retoma o razonete da contabilidade: o que sai fica à esquerda, o que entra fica à direita. As regras completas estão em [`docs/ux-ui.md`](docs/ux-ui.md).

---

## 2. Funcionalidades Implementadas

- **Landing Page Institucional (Tela 01):** Apresentação do produto com cenas ligadas à rolagem (régua do mês, esfera de lançamentos e passos iniciais), perguntas frequentes e acesso direto ao painel. Com movimento reduzido no sistema, tudo aparece parado e completo.
- **Painel Executivo / Dashboard (Tela 03):** 
  - Saldo do período em destaque, com a diferença para o mês anterior e despesas e receitas comparadas na mesma escala.
  - Orçamentos mais usados do mês e avanço das metas ao lado do gráfico.
  - Abertura no mês mais recente com lançamentos, com aviso quando não é o mês atual.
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
- **Gestão de Categorias (Tela 08):** Cadastro, edição, escolha de paleta de cores e proteção de integridade referencial: impede a exclusão de categorias que possuem lançamentos ativos e oferece fluxo assistido de reclassificação.
- **Configurações e Gestão de Backup (Tela 09):** Preferências visuais (nome, moeda, chave toggle de tema claro/escuro), exportação de backup completo em `.json`, importação com validação de esquema, restauração de dados demo e limpeza total.
- **Login e Cadastro Demonstrativo (Tela 02):** Interface elegante com extração inteligente de nome pelo e-mail e aviso sobre o modo demonstração com LocalStorage.
- **Responsividade e Estados de Interface (Tela 10):** Barra de atalhos inferior e menu de tela cheia em telas móveis (até 768px), janelas que sobem da base no celular e estados vazios com a próxima ação indicada.

---

## 3. Tecnologias Utilizadas

- **React 18:** Componentização modular, reatividade declarativa de estado e eliminação de manipulações manuais de nós do navegador.
- **TypeScript (Modo Estrito):** Tipagem estática de ponta a ponta para transações, categorias, orçamentos, metas e preferências, prevenindo falhas de execução.
- **Vite:** Ferramenta de build moderna de inicialização instantânea e compilação otimizada para produção.
- **HTML5 Semântico:** Estruturação orientada a acessibilidade (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, `<dialog>`, `<table>`).
- **CSS3 Puro com Tokens de Design:** Cores, tipografia, espaçamentos e curvas de movimento centralizados em `src/css/tokens.css`, com os dois temas.
- **Recursos Gráficos Vetoriais (SVG):** Logotipo, ícones e gráficos desenvolvidos internamente em SVG.
- **LocalStorage API:** Persistência de dados segura com versionamento de esquema (`2.0.0`) e eventos customizados para reatividade.

---

## 4. Estrutura de Pastas do Projeto

```text
finflow/
├── index.html                   # Casca leve de entrada da aplicação React (~25 linhas)
├── package.json                 # Dependências do projeto (React, TypeScript, Vite)
├── tsconfig.json                # Configurações do compilador TypeScript em modo estrito
├── vite.config.ts               # Configuração do Vite com caminhos relativos para GitHub Pages
├── README.md                    # Apresentação, telas e documentação geral do projeto
├── guide.md                     # Diretrizes permanentes de engenharia e sincronização
│
├── public/                      # Recursos visuais estáticos entregues pelo Vite
│   ├── fonts/                   # Host Grotesk (licença OFL) servida junto com o site
│   └── img/                     # Símbolo da marca usado no ícone da aba
│
├── src/
│   ├── main.tsx                 # Ponto de entrada do React e importação dos estilos CSS
│   ├── App.tsx                  # Roteador SPA baseado em Hash (#/) e Casca Principal
│   │
│   ├── types/                   # Modelos e contratos tipados (Transacao, Categoria, Meta, Orcamento)
│   │   └── index.ts
│   │
│   ├── css/                     # Sistema de design modular em Vanilla CSS
│   │   ├── tokens.css           # Variáveis de cor, tipografia e espaçamento
│   │   ├── reset.css            # Normalização de estilo entre navegadores
│   │   ├── base.css             # Estilos fundamentais e acessibilidade (:focus-visible)
│   │   ├── layout.css           # Estrutura de casca (app-shell, sidebar, títulos e menu)
│   │   ├── components.css       # Botões, formulários, janelas, escalas, etiquetas e gráficos
│   │   ├── pages.css            # Estilos específicos de cada tela do aplicativo
│   │   ├── public.css           # Página inicial, Sobre e cenas de rolagem
│   │   └── responsive.css       # Regras para tablets e celulares (barra inferior e cenas em coluna)
│   │
│   ├── services/                # Camada de regras de negócio e persistência no LocalStorage
│   │   ├── storage.ts           # Gestão do LocalStorage, dados demo, migração e backup JSON
│   │   ├── transactionService.ts# Lógica de negócio de transações, filtros, totais e tendências
│   │   ├── budgetService.ts     # Acompanhamento de limites de gastos mensais e alertas
│   │   ├── goalService.ts       # Metas de economia e cálculo de aportes
│   │   ├── categoryService.ts   # Categorias e proteção de integridade referencial
│   │   └── reportService.ts     # Agregações analíticas mensais e distribuição de gastos
│   │
│   ├── utils/                   # Utilitários puros
│   │   ├── format.ts            # Formatação em Real brasileiro (R$), porcentagens e moedas
│   │   ├── dates.ts             # Manipulação de datas, meses retroativos e datas relativas
│   │   └── csv.ts               # Exportação de extrato formatado para planilhas Excel/CSV
│   │
│   ├── hooks/                   # Custom Hooks do React
│   │   ├── useFinflowData.ts    # Reatividade automática perante mudanças no LocalStorage
│   │   ├── useDialogFocus.ts    # Foco preso, Esc e retorno do foco em janelas e menus
│   │   ├── useScrollScene.ts    # Cenas da página inicial ligadas à rolagem
│   │   ├── useReveal.ts         # Entrada de textos e linhas quando chegam à tela
│   │   └── useElementWidth.ts   # Largura real do gráfico para desenhar sem distorção
│   │
│   ├── components/              # Componentes React modulares e reutilizáveis
│   │   ├── layout/              # Sidebar, MobileNav, FullMenu e PageHead
│   │   ├── common/              # Modal acessível, EmptyState, Scale, ícones e ações de linha
│   │   ├── charts/              # Gráficos vetoriais SVG de fluxo, barras e anéis circulares
│   │   ├── forms/               # Escolha de tipo e de cor com botões de opção nativos
│   │   ├── brand/               # Marca e links de autoria
│   │   ├── landing/             # Cenas, cabeçalho e rodapé das páginas públicas
│   │   └── modals/              # Modais de formulário (transação, orçamento, meta, categoria)
│   │
│   └── pages/                   # Componentes dedicados para cada tela da aplicação
│       ├── LandingPage.tsx      # Página inicial institucional pública
│       ├── AboutPage.tsx        # Página sobre o projeto e tecnologias
│       ├── LoginPage.tsx        # Tela de acesso em modo demonstração
│       ├── DashboardPage.tsx    # Painel geral com cartões de saldo e fluxo financeiro
│       ├── TransactionsPage.tsx # Gestão de receitas e despesas com busca e filtros
│       ├── BudgetsPage.tsx      # Orçamentos por categoria e metas de economia
│       ├── ReportsPage.tsx      # Relatórios analíticos e tendências de gastos
│       ├── CategoriesPage.tsx   # Gestão de categorias com controle de integridade
│       └── SettingsPage.tsx     # Preferências, alternância de tema e backups
│
└── docs/                        # Documentação técnica de apoio
    └── screenshots/             # Capturas de tela para apresentação visual
```

---

## 5. Como Executar Localmente

Para rodar o Finflow em ambiente de desenvolvimento local:

**Método rápido (Windows):**
Basta dar dois cliques no arquivo `iniciar.bat` localizado na pasta raiz do projeto. Ele verifica e instala as dependências automaticamente caso necessário, inicia o servidor Vite e abre o navegador direto no Finflow.

**Método via terminal:**
1. Certifique-se de ter o **Node.js** (versão 18 ou superior) instalado em sua máquina.
2. Abra o terminal na pasta raiz do projeto e instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o servidor de desenvolvimento do Vite:
   ```bash
   npm run dev
   ```
4. O terminal indicará o endereço local de acesso (geralmente `http://localhost:5173/`). Abra este endereço em seu navegador.

Para gerar a versão otimizada de produção:
```bash
npm run build
```
Os arquivos prontos e estáticos serão gerados dentro da pasta `dist/`.

---

## 6. Como Publicar no GitHub Pages

O projeto utiliza caminhos relativos configurados no `vite.config.ts` (`base: './'`) e roteamento por Hash (`#/`), com deploy automatizado em `.github/workflows/deploy.yml`:

1. Na primeira configuração do repositório, acesse **Settings** > **Pages** no GitHub e defina **Source** como **GitHub Actions**.
2. A cada push na branch `main`, o workflow instala as dependências, executa `npm run build` e publica automaticamente a pasta compilada `dist/`.

---

## 7. Histórico Recente de Alterações

- **22/12/2026:** Novo visual em todas as telas na branch `redesign-visual`: paleta original em verde-água e menta, painel reorganizado com orçamentos e metas à vista, régua vertical como eixo, Host Grotesk servida pelo próprio site e página inicial com cenas de rolagem. Regras de negócio, formato dos dados salvos, CSV e backup não mudaram.
- **09/11/2026:** Adicionado o workflow de deploy em `.github/workflows/deploy.yml` para publicação automática da build Vite no GitHub Pages e concluído o merge da branch `refactor-estrutura` na `main`.
- **01/11/2026:** Migração da arquitetura para React com TypeScript e Vite na branch `refactor-estrutura`, modularizando todas as telas em componentes dedicados, reduzindo o arquivo `index.html` de mais de 1.100 linhas para 25 linhas, adicionando suporte à exportação de extrato em `.csv` e edição direta de orçamentos e metas, mantendo 100% da identidade visual, estilos e persistência local intactos.

---

## 8. Contato e Conexão Profissional

Projeto idealizado e desenvolvido por **Breno dos Santos Santana**:

- **LinkedIn:** [https://www.linkedin.com/in/breno-dos-santos-santana-2723a4213](https://www.linkedin.com/in/breno-dos-santos-santana-2723a4213)

---

*Finflow &copy; 2026 — Desenvolvido com carinho e precisão técnica para avaliação em vagas de estágio e júnior Front-end.*
