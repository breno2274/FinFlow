# Modelo de Dados — Finflow

**Autor:** Breno dos Santos Santana
**Versão do esquema:** 3.0.0

---

## 1. Três formatos, um significado

| Onde | Formato | Definido em |
|---|---|---|
| Site | Valores em reais (`amount: 185.4`) | `src/types/index.ts` |
| API e banco | Valores em centavos inteiros (`amountCents: 18540`) | `server/src/Finflow.Api/Contracts/` e migrações |
| Backup | Igual ao site | `src/services/backup.ts` |

A conversão acontece só em `src/services/remoteRepository.ts`. As tabelas do banco estão em [`diagramas/modelo-de-dados.mmd`](diagramas/modelo-de-dados.mmd).

---

## 2. Entidades no site

### Transação (`Transaction`)

| Atributo | Obrigatório | Regra |
|---|---|---|
| `id` | Sim | Criado pelo servidor na conta e pelo navegador na demonstração |
| `description` | Sim | Até 120 caracteres e no máximo 5 algarismos |
| `amount` | Sim | Maior que zero, com duas casas |
| `type` | Sim | `receita` ou `despesa`, igual ao da categoria |
| `categoryId` | Sim | Categoria da mesma pessoa |
| `date` | Sim | `AAAA-MM-DD` |
| `notes` | Não | Até 500 caracteres |

### Categoria (`Category`)

| Atributo | Obrigatório | Regra |
|---|---|---|
| `name` | Sim | Até 60 caracteres, único dentro do tipo |
| `type` | Sim | Não muda depois que a categoria tem registros |
| `color` | Sim | `#RRGGBB` |

### Orçamento (`Budget`)

| Atributo | Obrigatório | Regra |
|---|---|---|
| `categoryId` | Sim | Categoria de despesa |
| `limitAmount` | Sim | Maior que zero |
| `monthKey` | Sim | `AAAA-MM`. Um orçamento por categoria e mês |

### Meta (`Goal`)

| Atributo | Obrigatório | Regra |
|---|---|---|
| `name` | Sim | Até 80 caracteres |
| `targetAmount` | Sim | Maior que zero |
| `currentAmount` | Sim | Zero ou mais |
| `targetDate` | Não | `AAAA-MM-DD` |
| `color` | Sim | `#RRGGBB` |

### Perfil (`Profile`)

Nome, tema (`light` ou `dark`) e, para quem tem conta, o e-mail.

---

## 3. O que fica no navegador

| Chave | Conteúdo |
|---|---|
| `finflow_theme` | Tema, para a página não piscar ao abrir |
| `finflow_mode` | `demo` ou `account` |
| `finflow_demo` | Dados da demonstração |

Nada da conta é gravado aqui. A sessão fica em um cookie que o código do site não consegue ler.

---

## 4. Integridade

1. **Exclusão de categoria:** recusada se houver transações. Os orçamentos dela saem junto.
2. **Limites por conta:** 5.000 transações, 100 categorias, 1.200 orçamentos e 100 metas.
3. **Isolamento:** toda tabela tem `user_id`, e o banco recusa um registro que aponte para a categoria de outra pessoa.
4. **Restaurar backup:** tudo ou nada. Arquivos de versões antigas são consertados quando dá (cores curtas, categorias repetidas, registros sem categoria) e recusados quando não dá (datas ou valores inválidos).
