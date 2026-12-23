# Publicação — Finflow

Tudo é feito neste computador, com comandos. Nenhum segredo fica no repositório, que é público, nem no GitHub.

---

## 1. Primeira vez

### 1.1. Contas

Crie uma conta gratuita em cada serviço. **Nenhum pede cartão; se algum pedir, não cadastre.** Ative a verificação em duas etapas nos três.

| Serviço | Endereço | Para quê |
|---|---|---|
| Cloudflare | https://dash.cloudflare.com/sign-up | Site e borda. Abra "Workers & Pages" uma vez para ganhar o endereço `workers.dev` |
| Neon | https://console.neon.tech/signup | Banco |
| Render | https://dashboard.render.com/register | Servidor |

### 1.2. Entrar pelo computador

```powershell
winget install render.cli
```

```powershell
npx wrangler login --scopes account:read user:read workers:write workers_scripts:write
```

```powershell
npx neonctl@9.23.0 auth
```

```powershell
render login
```

Cada um abre o navegador para você autorizar. O do Cloudflare pede só o necessário para publicar: o padrão dele inclui até cobrança.

Se aparecer `SELF_SIGNED_CERT_IN_CHAIN`, um antivírus está inspecionando as conexões. Rode antes, no mesmo terminal, para usar os certificados em que o Windows confia. Nunca desligue a verificação de certificados.

```powershell
$env:NODE_USE_SYSTEM_CA = '1'
```

### 1.3. Criar

Com a `main` enviada ao GitHub:

```powershell
npm run nuvem:criar
```

O comando sorteia os segredos, prepara o banco, publica o site, cria o servidor e liga os dois. Se parar no meio, rode de novo: ele continua com os mesmos valores.

### 1.4. Guardar as chaves

`copias/chaves-de-cifra.txt` tem as chaves que abrem os textos do banco. **Guarde em um gerenciador de senhas e apague o arquivo.** Se o Render perder essas chaves e não houver cópia, nomes, descrições e observações se perdem.

---

## 2. No dia a dia

| Para | Comando |
|---|---|
| Publicar tudo o que está na `main` | `npm run publicar` |
| Publicar só o site e a borda | `npm run publicar -- --site` |
| Baixar uma cópia do banco para `copias/` | `npm run banco:copiar` |
| Restaurar uma cópia em um banco vazio | `npm run banco:restaurar -- copias/arquivo.zip` |

`npm run publicar` verifica o projeto, aplica as migrações, publica o servidor e por fim o site. Se a verificação falhar, nada é publicado.

Faça uma cópia do banco de tempos em tempos. O plano gratuito do Neon só volta algumas horas no tempo.

---

## 3. Onde fica cada segredo

| Segredo | Onde vive | Como trocar |
|---|---|---|
| `EDGE_SECRET` e `Edge__Secret` | Cloudflare e Render, com o mesmo valor | Gerar outro e trocar nos dois |
| `API_ORIGIN` | Cloudflare | Endereço do servidor no Render |
| `Database__Url` | Render | `npm run banco:preparar` com uma senha nova e trocar no Render |
| `Encryption__Keys__1` e `Encryption__EmailKey` | Render e a sua cópia | Ver "Se algo der errado" em [`../seguranca/ameacas.md`](../seguranca/ameacas.md) |
| Senha do dono do banco | Neon | Painel do Neon. A API não a conhece |

---

## 4. Se algo parar

| Sinal | Causa provável | O que fazer |
|---|---|---|
| A conta demora cerca de um minuto para abrir | O Render reiniciou | Nada; volta sozinho |
| "Não foi possível falar com o servidor" por mais tempo | Servidor fora do ar ou cota do mês esgotada | Olhar o painel do Render |
| Erros ao gravar, com o servidor no ar | Cota do Neon esgotada | Olhar o painel do Neon |
| O site abre, mas `/api` falha para todos | Segredo da borda diferente nos dois lados | Trocar nos dois |
