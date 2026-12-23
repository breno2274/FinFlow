# Diretrizes de Desenvolvimento — Finflow

Regras para qualquer pessoa ou agente de IA que altere este repositório.

> **Código, comentários, diagramas e documentação andam juntos.** A implementação é a fonte da verdade: a documentação descreve o que existe.

---

## 1. Antes de alterar

1. Leia o `README.md` e `docs/arquitetura.md`.
2. Localize os arquivos afetados e entenda o comportamento atual.
3. Veja em `tests/roteiro-de-testes.md` e nos testes automáticos o que cobre a parte alterada.

---

## 2. Durante

1. **Camadas do site:** telas em `src/pages/` e `src/components/`; regras em `src/services/`; funções puras em `src/utils/`. Só `src/services/session.ts` e `src/utils/theme.ts` usam o LocalStorage. Só `src/services/api.ts` fala com o servidor.
2. **Camadas do servidor:** `Finflow.Api → Finflow.Data → Finflow.Domain`. Regra de negócio fica no domínio.
3. **Reaproveite** componentes, classes e tokens. Nada de avisos flutuantes (toasts).
4. **Dependência nova** só com aprovação e um registro em `docs/decisoes-tecnicas.md`. Nunca uma paga.
5. **Nomes em inglês, textos da tela e comentários em português.** O comentário explica a intenção, não repete o código. Texto da tela é para quem nunca usou um sistema assim: sem siglas nem termos técnicos, e sempre "transação", nunca "lançamento" ou "movimentação".
6. **Estilo:** 2 espaços e aspas simples no site; o `dotnet build` confere o do servidor.

### Segurança

1. O repositório é **público**: nenhum segredo, endereço de banco, cópia ou dado pessoal entra nele.
2. Rota nova exige sessão. Uma rota pública precisa ser incluída na lista de `EndpointPolicyTests`.
3. Tabela nova precisa de `user_id`, isolamento por linha, permissões em `DatabaseSetup.cs` e um caso em `RowLevelSecurityTests`.
4. O servidor confere tudo de novo. O que vem do navegador não é confiável, nem o identificador do usuário.
5. Dado da conta nunca vai para o LocalStorage, para logs ou para mensagens de erro.
6. Script ou estilo de fora é bloqueado por `public/_headers`. Não afrouxe essa política.

---

## 3. O que atualizar junto

| Mudou | Atualize |
|---|---|
| Aparência | `docs/ux-ui.md` |
| Funcionalidade | `docs/requisitos.md`, `tests/roteiro-de-testes.md` e os diagramas de fluxo |
| Dados | `docs/modelo-de-dados.md`, o diagrama, uma migração e `src/services/accountApi.ts` |
| Rotas ou segurança | `docs/backend/desenho.md` e `docs/seguranca/ameacas.md` |
| Arquitetura ou biblioteca | `docs/arquitetura.md` e `docs/decisoes-tecnicas.md` |
| Publicação | `docs/backend/publicacao.md` |

---

## 4. Antes de entregar

1. `npm run verificar` passa inteiro.
2. As telas alteradas foram abertas no navegador, no computador e no celular, sem erros no console.
3. O relato diz o que mudou, o que foi testado e o que não pôde ser verificado.
