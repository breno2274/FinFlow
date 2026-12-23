# Especificação de Requisitos — Finflow

**Autor:** Breno dos Santos Santana
**Versão:** 3.0

---

## 1. Produto

Controle financeiro pessoal: receitas, despesas, limites de orçamento e metas de economia em um painel só, com conta para usar em qualquer aparelho e uma demonstração que dispensa cadastro.

---

## 2. Requisitos funcionais

| ID | Requisito | Onde está |
|---|---|---|
| **RF01** | **Página inicial:** proposta, recursos, perguntas e chamada para criar conta ou ver a demonstração | `src/pages/LandingPage.tsx` |
| **RF02** | **Painel:** saldo, receitas, despesas e metas do período escolhido | `src/pages/DashboardPage.tsx` |
| **RF03** | **Fluxo financeiro:** evolução de entradas e saídas dos últimos meses em SVG | `src/components/charts/FlowChart.tsx` |
| **RF04** | **Transações recentes:** últimos lançamentos com tipo, categoria e data relativa | `src/services/transactionService.ts` |
| **RF05** | **Cadastro e edição de transações** com validação e categorias por tipo | `src/components/modals/TransactionModal.tsx` |
| **RF06** | **Busca e filtros** por texto, mês, tipo e categoria | `src/pages/TransactionsPage.tsx` |
| **RF07** | **Paginação** dos lançamentos | `src/services/transactionService.ts` |
| **RF08** | **Orçamentos mensais** por categoria, com aviso a partir de 80% e de 100% | `src/services/budgetService.ts` |
| **RF09** | **Metas de economia** com aportes | `src/services/goalService.ts` |
| **RF10** | **Relatórios:** comparativo mensal e distribuição por categoria | `src/pages/ReportsPage.tsx` |
| **RF11** | **Categorias** com cor e tipo | `src/pages/CategoriesPage.tsx` |
| **RF12** | **Categoria em uso não pode ser excluída** | `src/services/categoryService.ts` e servidor |
| **RF13** | **Exportação** em JSON e em CSV | `src/services/backup.ts` e `src/utils/csv.ts` |
| **RF14** | **Restauração de backup** com conferência e conserto de arquivos antigos | `src/services/backup.ts` |
| **RF15** | **Limpeza dos registros** e, na demonstração, volta aos exemplos | `src/pages/SettingsPage.tsx` |
| **RF16** | **Contas:** cadastro, entrada, saída, troca de senha, saída de todos os aparelhos e exclusão | `server/src/Finflow.Api/Endpoints/` |
| **RF17** | **Página Sobre** | `src/pages/AboutPage.tsx` |
| **RF18** | **Demonstração sem conta**, com exemplos do mês atual e sem falar com o servidor | `src/services/localRepository.ts` |
| **RF19** | **Levar a demonstração para a conta** no cadastro | `src/services/session.ts` |

**Planejado:** recuperação de senha por e-mail.

---

## 3. Requisitos não funcionais

| ID | Categoria | Requisito |
|---|---|---|
| **RNF01** | **Custo** | Funcionar só com planos gratuitos, sem cartão cadastrado |
| **RNF02** | **Disponibilidade** | Site e servidor no ar o tempo todo; a demonstração não depende do servidor |
| **RNF03** | **Isolamento** | Uma pessoa nunca alcança os dados de outra, mesmo que uma camada falhe |
| **RNF04** | **Sigilo** | Textos cifrados no banco; nada pessoal em logs, erros ou no LocalStorage |
| **RNF05** | **Acessibilidade** | Teclado, foco visível, leitores de tela e movimento reduzido |
| **RNF06** | **Responsividade** | De 320px a telas grandes, sem rolagem horizontal |
| **RNF07** | **Verificação** | `npm run verificar` cobre tipos, testes, build, dependências vulneráveis e segredos |
