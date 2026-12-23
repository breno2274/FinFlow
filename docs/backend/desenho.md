# Desenho do Backend — Finflow

**Autor:** Breno dos Santos Santana
**Data:** 23/12/2026
**Status:** construído

---

## 1. Objetivo

Dar ao Finflow contas de verdade: a pessoa cria uma conta, entra em qualquer aparelho e encontra as mesmas transações. As telas internas só abrem para quem entrou.

### Metas

- Backend em C#, com banco relacional.
- Site e backend disponíveis o tempo todo, sem assinatura e sem cartão cadastrado.
- Dados de uma pessoa inacessíveis para as outras, mesmo que uma camada de proteção falhe.
- Um vazamento do banco não revela quem é o dono dos dados nem o que foi escrito neles.

### Fora do escopo

- Recuperação de senha por e-mail (exige um serviço de envio). No lugar dela há o código de recuperação, na seção 8.
- Login com Google, contas compartilhadas, conexão com bancos.
- Uso sem internet.

---

## 2. Caminhos considerados

| Caminho | Prós | Contras | Decisão |
|---|---|---|---|
| Tudo no Cloudflare, em TypeScript, com D1 | Um provedor só, nunca dorme | Deixa de ser C#; 10 ms de CPU por pedido não comportam a conferência segura de senha | Recusado pelo dono, que quer C# |
| C# no Render com monitor externo | Mantém C# | Expõe o endereço do servidor; cookie de outro domínio não funciona em todos os navegadores | Substituído pelo caminho abaixo |
| **Site e entrada no Cloudflare, C# no Render, Postgres no Neon** | Site sempre no ar; um endereço só; o servidor só aceita pedidos vindos do Cloudflare; o próprio Cloudflare mantém o servidor acordado | Três provedores | **Escolhido** |

O Cloudflare só executa C# no plano pago (containers) ou de forma experimental (WebAssembly). Por isso ele hospeda o site e a porta de entrada, e o C# roda atrás dele.

---

## 3. Visão geral

```mermaid
graph LR
    Pessoa["Navegador"] -->|HTTPS| Borda
    subgraph Cloudflare
        Site["Arquivos do site"]
        Borda["Borda (Worker)"]
        Relogio["Agendador, a cada 10 min"]
    end
    Pessoa -->|HTTPS| Site
    Borda -->|"/api, com segredo da borda"| Api
    Relogio -->|"/health"| Api
    subgraph Render
        Api["API em C# (container sem root)"]
    end
    Api -->|"TLS, usuário sem poder de dono"| Banco
    subgraph Neon
        Banco[("PostgreSQL com isolamento por linha")]
    end
```

- **Site:** arquivos estáticos do React, servidos pelo Cloudflare. Pedidos a eles são ilimitados no plano grátis.
- **Borda:** Worker pequeno que só recebe `/api/*`. Limita tamanho e origem, anota o IP real, acrescenta o segredo da borda e repassa.
- **Agendador:** chama `/health` a cada 10 minutos. O Render dorme depois de 15 minutos sem tráfego. `/health` **não toca no banco**, para não gastar as horas de CPU do Neon.
- **API:** C# com ASP.NET Core 10 (LTS). Recusa qualquer pedido sem o segredo da borda.
- **Banco:** PostgreSQL no Neon. Pausa sozinho e volta em centenas de milissegundos.

### Limites dos planos gratuitos (conferidos em 23/12/2026)

| Serviço | Limite | Ao passar |
|---|---|---|
| Cloudflare Workers | 100 mil pedidos à API por dia, 10 ms de CPU cada | Erro até 00:00 UTC |
| Render | 750 horas por mês (um mês tem até 744) e 5 GB de tráfego | Suspende até o mês seguinte |
| Neon | 1 GB, 100 horas de CPU por mês | Suspende até o ciclo seguinte |

Sem cartão cadastrado, nenhum deles cobra.

---

## 4. Organização do código

```text
finflow/
├── src/                     Site em React
├── edge/                    Borda no Cloudflare (Worker)
├── server/
│   ├── src/
│   │   ├── Finflow.Domain/  Entidades e regras, sem dependências
│   │   ├── Finflow.Data/    EF Core, migrações, isolamento por linha e cifra
│   │   └── Finflow.Api/     Endpoints, sessão, limites e cabeçalhos
│   ├── tests/
│   │   ├── Finflow.Domain.Tests/
│   │   └── Finflow.Api.Tests/   Contra um PostgreSQL de verdade
│   └── Dockerfile
├── pages/                   Aviso de mudança no endereço antigo
└── scripts/                 Ambiente local, verificação e cópia de segurança
```

Dependências: `Api → Data → Domain`. O domínio não conhece banco nem HTTP. Identificadores em inglês e comentários em português, como no restante do Finflow.

---

## 5. Modelo de dados

| Tabela | Colunas principais | Regras no banco |
|---|---|---|
| `users` | id, email_hash, email_cipher, name_cipher, password_hash, recovery_hash | `email_hash` único; `recovery_hash` vazio em contas sem código |
| `sessions` | token_hash, user_id, created_at, last_seen_at, expires_at | Apagada com o usuário |
| `preferences` | user_id, theme | Uma por usuário |
| `categories` | id, user_id, name_cipher, type, color | `(user_id, id)` único |
| `transactions` | id, user_id, category_id, description_cipher, notes_cipher, amount_cents, type, date | Valor maior que zero; categoria do mesmo usuário |
| `budgets` | id, user_id, category_id, limit_cents, month | Um por categoria e mês |
| `goals` | id, user_id, name_cipher, target_cents, current_cents, target_date, color | Valores não negativos |

- **Dinheiro em centavos**, em número inteiro. Nenhuma conta usa ponto flutuante.
- As chaves estrangeiras para categorias incluem o usuário: `(user_id, category_id)`. O próprio banco recusa um lançamento que aponte para a categoria de outra pessoa.
- Apagar a conta apaga tudo em cascata.

---

## 6. API

Todas as rotas ficam em `/api`, trocam JSON e exigem sessão, salvo indicação. Erros seguem o formato `ProblemDetails`, com um `code` estável e mensagem em português.

| Rota | O que faz |
|---|---|
| `POST /account/register` | Cria a conta, abre a sessão e devolve o código de recuperação (pública) |
| `POST /account/login` | Abre a sessão (pública) |
| `POST /account/recover` | Troca a senha com o código de recuperação, encerra todas as sessões e devolve o código seguinte (pública) |
| `POST /account/recovery-code` | Cria outro código de recuperação (pede a senha) |
| `POST /account/logout` | Encerra a sessão atual |
| `POST /account/logout-all` | Encerra todas as sessões |
| `PUT /account/profile` | Troca nome e tema |
| `POST /account/password` | Troca a senha (pede a atual) e derruba as outras sessões |
| `POST /account/delete` | Apaga a conta e os dados (pede a senha) |
| `GET /data` | Perfil e todos os dados da pessoa, para montar as telas |
| `POST /data/clear` | Apaga transações, orçamentos e metas |
| `POST`, `PUT /{id}`, `DELETE /{id}` em `/transactions`, `/categories`, `/budgets`, `/goals` | Cadastro |
| `POST /goals/{id}/contributions` | Soma um valor guardado de forma atômica |
| `GET /status` | Responde vazio; o site a usa para acordar o servidor antes do cadastro (pública) |

Fora de `/api` existe só `GET /health`, que responde se o processo está de pé.

---

## 7. Site

As telas leem os dados de forma síncrona a partir de `src/services/storage.ts`. Isso continua: o arquivo guarda os dados em memória e grava pela API (`accountApi.ts`). A tela só muda depois que o servidor confirma; se falhar, o formulário continua aberto com o motivo. Os dados da conta **nunca** são gravados no LocalStorage.

O endereço antigo do GitHub Pages passa a redirecionar. Como os dados do navegador pertencem ao endereço, quem anotou transações lá recebe antes a opção de baixar uma planilha.

---

## 8. Segurança

O detalhamento, com as ameaças e os testes que cobrem cada uma, está em [`../seguranca/ameacas.md`](../seguranca/ameacas.md). Resumo das decisões:

1. **Negar por padrão.** Toda rota exige sessão; as públicas são declaradas uma a uma, e um teste falha se surgir outra.
2. **Isolamento em três camadas:** filtro por usuário no código, chave estrangeira composta e isolamento por linha (RLS) no PostgreSQL.
3. **O servidor confere tudo.** Campos desconhecidos são recusados, e o usuário vem sempre da sessão, nunca do pedido.
4. **Senhas** com PBKDF2-HMAC-SHA512 e 220 mil iterações (OWASP), mínimo de 10 caracteres e recusa das que já vazaram.
5. **Sessão no servidor.** O cookie leva um número aleatório de 256 bits; o banco guarda só o resumo dele. `__Host-`, `HttpOnly`, `Secure` e `SameSite=Strict`. A sessão dura 180 dias sem uso e 400 no total, para o login ficar salvo no aparelho; sair, trocar a senha ou recuperá-la a encerra no servidor.
6. **Código de recuperação** de 16 caracteres sorteados (80 bits), mostrado uma vez. O banco guarda só o resumo, com o mesmo cálculo da senha. Ele vale uma vez, e a resposta é igual para e-mail inexistente, conta sem código e código errado.
7. **Textos cifrados** com AES-256-GCM antes de chegar ao banco: nome, e-mail, descrições, observações e nomes de categorias e metas.
8. **Limites** por IP e por conta, e teto de contas e de registros para ninguém esgotar o plano grátis.
9. **Logs sem dados pessoais** e erros sem detalhes internos.
10. **Segredos fora do repositório**, que é público.

---

## 9. Testes

- Domínio: regras puras, sem banco.
- API: contra um PostgreSQL de verdade, com o mesmo usuário restrito da produção. Cobre acesso cruzado entre contas em todas as rotas, isolamento por linha, cifra, sessão, limites e entradas maliciosas.
- Borda e site: Vitest.
- `npm run verificar` roda tudo, além da busca por dependências vulneráveis e por segredos.

---

## 10. Riscos aceitos

- O Render pode reiniciar o serviço grátis a qualquer momento e não o recomenda para produção. As páginas públicas continuam no ar; a tela de abertura avisa e tenta de novo.
- Quem perder a senha **e** o código de recuperação perde o acesso. O cadastro e as Configurações avisam.
- Os planos gratuitos podem mudar. A API é um container comum, o banco é PostgreSQL padrão e há comando de cópia: dá para mudar de provedor.
