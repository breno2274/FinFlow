# Especificação de Requisitos — Finflow

**Autor:** Breno dos Santos Santana
**Versão:** 3.0

---

## 1. Produto

Controle financeiro pessoal: receitas, despesas, limites de orçamento e metas de economia em um painel só, com conta para usar em qualquer aparelho.

---

## 2. Requisitos funcionais

| ID | Requisito | Onde está |
|---|---|---|
| **RF01** | **Página inicial:** proposta, recursos, perguntas e chamada para criar conta ou entrar | `src/pages/LandingPage.tsx` |
| **RF02** | **Painel:** saldo, receitas, despesas e metas do período escolhido | `src/pages/DashboardPage.tsx` |
| **RF03** | **Receitas e despesas:** evolução de entradas e saídas dos últimos meses em SVG | `src/components/charts/FlowChart.tsx` |
| **RF04** | **Transações recentes:** as últimas, com tipo, categoria e data relativa | `src/services/transactionService.ts` |
| **RF05** | **Cadastro e edição de transações** com validação e categorias por tipo | `src/components/modals/TransactionModal.tsx` |
| **RF06** | **Busca e filtros** por texto, mês, tipo e categoria | `src/pages/TransactionsPage.tsx` |
| **RF07** | **Paginação** das transações | `src/services/transactionService.ts` |
| **RF08** | **Orçamentos mensais** por categoria, com aviso a partir de 80% e ao passar do limite | `src/services/budgetService.ts` |
| **RF09** | **Metas de economia**, com soma do que foi guardado | `src/services/goalService.ts` |
| **RF10** | **Relatórios:** comparativo mensal e distribuição por categoria | `src/pages/ReportsPage.tsx` |
| **RF11** | **Categorias** com cor e tipo | `src/pages/CategoriesPage.tsx` |
| **RF12** | **Categoria em uso não pode ser excluída** | `src/services/categoryService.ts` e servidor |
| **RF13** | **Planilha** das transações, para Excel e Google Planilhas | `src/utils/spreadsheet.ts` |
| **RF14** | **Recuperação da senha** com um código entregue no cadastro, que vale uma vez | `src/pages/RecoverPage.tsx` e `AccountEndpoints.cs` |
| **RF15** | **Recomeçar do zero:** apaga transações, orçamentos e metas | `src/pages/SettingsPage.tsx` |
| **RF16** | **Contas:** cadastro, entrada, saída, troca de senha, saída de todos os aparelhos e exclusão | `server/src/Finflow.Api/Endpoints/` |
| **RF17** | **Página Sobre** | `src/pages/AboutPage.tsx` |
| **RF18** | **Telas internas só com conta aberta** | `src/components/layout/SessionGate.tsx` e servidor |
| **RF19** | **Login salvo:** quem entra continua conectado naquele aparelho até sair | `src/services/session.ts` e `Session.cs` |

**Retirados em 23/12/2026:** demonstração sem conta e backup em arquivo. Com os dados na conta, os dois deixavam a navegação mais confusa sem resolver um problema de quem usa.

**Ideia para depois:** recuperação de senha também por e-mail, que depende de um serviço de envio.

---

## 3. Requisitos não funcionais

| ID | Categoria | Requisito |
|---|---|---|
| **RNF01** | **Custo** | Funcionar só com planos gratuitos, sem cartão cadastrado |
| **RNF02** | **Disponibilidade** | Site e servidor no ar o tempo todo |
| **RNF03** | **Isolamento** | Uma pessoa nunca alcança os dados de outra, mesmo que uma camada falhe |
| **RNF04** | **Sigilo** | Textos cifrados no banco; nada pessoal em logs, erros ou no LocalStorage |
| **RNF05** | **Acessibilidade** | Teclado, foco visível, leitores de tela, contraste de 4,5:1 e movimento reduzido |
| **RNF06** | **Responsividade** | De 320px a telas grandes, sem rolagem horizontal |
| **RNF08** | **Linguagem** | Textos sem siglas nem termos técnicos, com a mesma palavra para a mesma coisa |
| **RNF07** | **Verificação** | `npm run verificar` cobre tipos, testes, build, dependências vulneráveis e segredos |
