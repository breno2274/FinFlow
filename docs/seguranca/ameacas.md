# Modelagem de Ameaças — Finflow

**Autor:** Breno dos Santos Santana
**Referências:** OWASP Top 10, OWASP ASVS 5.0 e OWASP Password Storage Cheat Sheet

Nenhum sistema é impossível de invadir. Este documento registra o que foi protegido, como, qual teste comprova e o que ficou como risco aceito.

---

## 1. O que precisa de proteção

| Bem | Por quê |
|---|---|
| Transações, orçamentos e metas | Mostram a vida financeira da pessoa |
| Nome e e-mail | Identificam a pessoa |
| Senhas e códigos de recuperação | Abrem a conta; senhas costumam ser repetidas em outros serviços |
| Sessões | Quem tem uma age como o dono da conta |
| Segredos do servidor | Abrem o banco e a cifra |

## 2. Fronteiras de confiança

1. **Navegador → Cloudflare:** tudo que chega é não confiável.
2. **Cloudflare → API:** só vale com o segredo da borda.
3. **API → banco:** usuário sem poder de dono, sujeito ao isolamento por linha.

---

## 3. Ameaças e proteções

| # | Ameaça | Proteção | Onde está o teste |
|---|---|---|---|
| A1 | Ler ou alterar dados de outra conta trocando o id | Filtro por usuário em toda consulta; registro alheio responde 404 | `IsolationTests` |
| A2 | Falha no filtro do código expõe outra conta | Isolamento por linha (RLS) no PostgreSQL; a API recusa conectar com um usuário que escape dele | `RowLevelSecurityTests` |
| A3 | Usar a categoria de outra pessoa | Chave estrangeira composta com o usuário | `IsolationTests`, `RowLevelSecurityTests` |
| A4 | Rota nova publicada sem proteção | Sessão exigida por padrão; lista fixa de rotas públicas | `EndpointPolicyTests` |
| A5 | Enviar campos a mais (`userId`, `id`) | JSON estrito: campo desconhecido é erro | `InputTests` |
| A6 | Injeção de SQL | Só consultas parametrizadas pelo EF Core | `InputTests` |
| A7 | Script injetado em descrições (XSS) | React escapa os textos; CSP sem script embutido | `InputTests`, `edge/headers.test.ts` |
| A8 | Pedido forjado por outro site (CSRF) | `SameSite=Strict`, conferência de `Origin` e cabeçalho próprio, na borda e na API | `EdgeGuardTests`, `edge/worker.test.ts` |
| A9 | Adivinhar senhas | Limite por IP e por e-mail, senha mínima de 10 e recusa de senhas vazadas | `RateLimitTests`, `AccountTests` |
| A10 | Descobrir quem tem conta pelo login | Mesma resposta e mesmo trabalho para e-mail inexistente | `AccountTests` |
| A11 | Roubo do cookie por script | `HttpOnly`, prefixo `__Host-` | `SessionTests` |
| A12 | Sessão roubada continua valendo | Sair, sair de todos, trocar e recuperar a senha revogam no servidor; expira em 180 dias parada e 400 no total | `SessionTests`, `RecoveryTests` |
| A13 | Vazamento do banco | Textos cifrados, e-mail pesquisado por HMAC, senhas e códigos de recuperação com PBKDF2 e só o resumo do token de sessão | `EncryptionTests`, `RecoveryTests` |
| A14 | Acesso direto à API, fora do Cloudflare | Segredo da borda comparado em tempo constante | `EdgeGuardTests` |
| A15 | Falsificar o IP para fugir dos limites | A borda descarta os cabeçalhos do visitante e usa o IP visto pelo Cloudflare | `edge/worker.test.ts` |
| A16 | Esgotar servidor ou banco | Limites de tamanho, de ritmo, de contas e de registros; fila para o cálculo de senha | `RateLimitTests`, `InputTests` |
| A17 | Erro revela detalhes internos | Resposta genérica com código; detalhes só no log | `InputTests` |
| A18 | Dados pessoais nos logs | O log guarda rota, status e duração; valores do banco nunca são registrados | `EncryptionTests` |
| A19 | Segredo publicado no repositório | Segredos só nos provedores; busca automática na verificação | `scripts/verificar.mjs` |
| A20 | Dependência vulnerável | Versões travadas e consulta de vulnerabilidades na verificação | `scripts/verificar.mjs` |
| A21 | Fórmula escondida em descrição executa no Excel | Texto que começa com `=`, `+`, `-` ou `@` é neutralizado na planilha | `src/utils/spreadsheet.test.ts` |
| A22 | Dados da conta esquecidos em computador compartilhado | Nada da conta vai para o LocalStorage; respostas com `no-store`; sair limpa a memória | `src/services/storage.test.ts` |
| A23 | Site copiado dentro de outro (clickjacking) | `frame-ancestors 'none'` | `edge/headers.test.ts` |
| A24 | Conexão do banco dividida entre pessoas mistura os dados | A API recusa o endereço `-pooler` do Neon | `DatabaseCopyTests` |
| A25 | Cópia do banco cai em mãos erradas | Textos continuam cifrados, sessões ficam de fora e a pasta `copias/` não entra no repositório | `DatabaseCopyTests` |
| A26 | A hospedagem devolve página ou cookie estranho | A borda só repassa respostas em JSON, com uma lista fechada de cabeçalhos e só o cookie do Finflow | `edge/worker.test.ts` |
| A27 | Adivinhar ou reaproveitar o código de recuperação | 80 bits sorteados, limite de tentativas próprio, uso único mesmo em pedidos simultâneos | `RecoveryTests` |
| A28 | Descobrir quem tem conta pela recuperação | Mesma resposta e mesmo trabalho para e-mail inexistente, conta sem código e código errado | `RecoveryTests` |

---

## 4. Riscos aceitos

| Risco | Motivo | O que reduz |
|---|---|---|
| O cadastro revela que um e-mail já tem conta | Sem enviar e-mail não há como avisar só o dono | Limite de cadastros por IP |
| O e-mail do cadastro não é confirmado | Mesmo motivo | O e-mail serve só para entrar; nada é enviado a ele |
| Valores e datas ficam legíveis no banco | O banco valida valor positivo e ordena por data | Sem nome, e-mail ou descrição, não apontam para ninguém |
| Quem controlar o Render lê os dados | A API precisa da chave para funcionar | Conta com verificação em duas etapas |
| Quem perde a senha e o código de recuperação perde o acesso | Sem enviar e-mail não há outro jeito de provar quem é o dono | O cadastro só segue depois de mostrar o código; Configurações cria outro |
| Quem acha o código de recuperação e sabe o e-mail toma a conta | O código existe para substituir a senha | Avisos para guardar em lugar seguro; o dono percebe, porque é desconectado de todos os aparelhos |
| A sessão longa favorece quem pega um aparelho desbloqueado | O login salvo foi um pedido de uso: ninguém quer entrar toda vez | Aviso na entrada, "Sair de todos os aparelhos" e senha pedida para trocar a senha, criar código ou excluir a conta |
| Perder as chaves de cifra perde os textos | É o que protege o banco se ele vazar | Cópia das chaves em um gerenciador de senhas |
| Os limites de ritmo zeram quando a API reinicia | Ficam na memória de uma única instância | O teto de contas fica no banco |

---

## 5. Se algo der errado

1. **Suspeita de sessão roubada:** Configurações, "Sair de todos os aparelhos", e trocar a senha.
2. **Segredo da borda exposto:** gerar outro, trocar no Render e no Cloudflare.
3. **Senha do banco exposta:** trocar no Neon e no Render; conferir as conexões recentes.
4. **Chave de cifra exposta:** acrescentar uma chave nova como atual e manter a antiga só para leitura (`Encryption__Keys`), regravar os dados e remover a antiga. Ainda não há comando pronto para regravar.
5. **Todas as sessões:** `DELETE FROM sessions;` derruba todo mundo.
