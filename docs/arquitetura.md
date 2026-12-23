# Arquitetura do Sistema — Finflow

**Autor:** Breno dos Santos Santana
**Versão:** 3.0.0

---

## 1. Visão geral

O Finflow tem três partes, cada uma em um provedor gratuito:

| Parte | Pasta | Onde roda | Papel |
|---|---|---|---|
| Site | `src/` | Cloudflare (arquivos estáticos) | Telas, regras de exibição e demonstração |
| Borda | `edge/` | Cloudflare (Worker) | Confere e repassa `/api`; mantém o servidor acordado |
| Servidor | `server/` | Render (container) | Contas, regras, cifra e acesso ao banco |
| Banco | migrações em `server/src/Finflow.Data/` | Neon (PostgreSQL) | Guarda os dados, isolados por pessoa |

Diagramas:

- [Partes e ligações](diagramas/arquitetura.mmd)
- [Caminho de um lançamento](diagramas/fluxo-de-dados.mmd)
- [Navegação](diagramas/fluxo-de-navegacao.mmd)
- [Banco de dados](diagramas/modelo-de-dados.mmd)

O porquê das escolhas do servidor está em [`backend/desenho.md`](backend/desenho.md), e as ameaças consideradas, em [`seguranca/ameacas.md`](seguranca/ameacas.md).

---

## 2. Site (`src/`)

- **`pages/`**: uma tela por arquivo.
- **`components/`**: janelas, gráficos em SVG, menus e campos.
- **`services/`**: regras e dados.
- **`hooks/`** e **`utils/`**: comportamento de tela e funções puras.

### 2.1. De onde vêm os dados

As telas leem tudo de `storage.ts`, que guarda os dados **em memória**. Quem grava é o repositório aberto:

| Modo | Repositório | Onde fica gravado |
|---|---|---|
| Demonstração | `localRepository.ts` | LocalStorage deste navegador. Nenhum pedido ao servidor |
| Conta | `remoteRepository.ts` | Servidor. Nada da conta vai para o LocalStorage |

A memória só muda **depois** que o repositório confirma. Se a gravação falha, a janela continua aberta com o motivo e as telas seguem mostrando o que está de fato gravado.

`session.ts` escolhe o modo, abre e fecha a conta. `SessionGate.tsx` segura as telas internas até os dados chegarem e avisa quando o servidor está acordando.

### 2.2. Regras repetidas de propósito

Nome único de categoria, um orçamento por categoria e mês e categoria em uso valem no site e no servidor. No site elas dão resposta imediata e cobrem a demonstração; no servidor elas são a garantia.

---

## 3. Borda (`edge/`)

`worker.ts` só recebe `/api/*`. Os arquivos do site saem direto do Cloudflare. Para cada pedido, ele:

1. recusa caminho, método, origem ou tamanho fora do esperado;
2. limita o ritmo por endereço, com limite menor para entrar e cadastrar;
3. monta os cabeçalhos do zero, com o segredo da borda e o IP visto pelo Cloudflare;
4. repassa ao servidor e devolve só os cabeçalhos conhecidos.

A cada 10 minutos ele chama `/health`, porque a hospedagem gratuita dorme depois de 15 minutos parada. Os cabeçalhos dos arquivos do site ficam em `public/_headers`.

---

## 4. Servidor (`server/`)

`Finflow.Api → Finflow.Data → Finflow.Domain`. O domínio não conhece banco nem HTTP.

- **`Finflow.Domain`**: entidades que não existem em estado inválido.
- **`Finflow.Data`**: EF Core, migrações, cifra dos textos e isolamento por linha. Também prepara, copia e restaura o banco.
- **`Finflow.Api`**: rotas, sessão, limites e erros.
- **`tools/Finflow.DbSetup`**: comando que usa a credencial de dono do banco. A API nunca a recebe.

---

## 5. Publicação

| O quê | Como |
|---|---|
| Tudo | `npm run publicar`: verifica, aplica migrações, publica o servidor e depois o site |
| Só o site e a borda | `npm run publicar -- --site` |
| Endereço antigo (GitHub Pages) | Sozinho, quando `pages/` muda na `main` |

O passo a passo está em [`backend/publicacao.md`](backend/publicacao.md).
