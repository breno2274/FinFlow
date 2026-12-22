# Guia de UX/UI e Design System — Finflow

**Autor:** Breno dos Santos Santana  
**Projeto:** Finflow

---

## 1. Ideia central

O Finflow se organiza em volta de uma **régua vertical**. Ela vem do razonete, o "T" da contabilidade: o que sai fica de um lado, o que entra fica do outro. No aplicativo a régua separa o menu do conteúdo; no painel e nos relatórios ela é o eixo de onde saem as barras; nas páginas públicas ela cruza o texto grande.

### 1.1. Cores

| Token | Tema claro | Tema escuro | Papel |
|---|---|---|---|
| `--paper` | `#FFFFFF` | `#0B0B0B` | Fundo |
| `--ink` | `#0B0B0B` | `#FFFFFF` | Texto, linhas e receitas |
| `--mist` | `#F2F2F2` | `#1B1B1B` | Blocos de apoio |
| `--grey` | `#636363` | `#A8A8A8` | Texto secundário |
| `--line` | `#DADADA` | `#383838` | Divisores |
| `--red` | `#C9271B` | `#FF6A5C` | Despesas e indicação de ação |

O vermelho tem só dois papéis: **marcar o que sai** e **apontar onde está a ação** (foco, item ativo, exclusão). Não deve ser usado como enfeite.

A classe `.inverted` troca as cores de um bloco nos dois temas. Ela marca o destaque de cada tela: economia líquida, meta concluída e a faixa da página inicial.

As cores das categorias aparecem apenas em pontos e anéis. Cores salvas por versões antigas são traduzidas na exibição por `displayColor()`, sem alterar os dados.

---

## 2. Tipografia

Uma família só, **Host Grotesk**, servida em `public/fonts/`. Títulos em peso 500, com espaçamento negativo e entrelinha curta, quebrados em degraus dos dois lados da régua. Valores usam algarismos de mesma largura (`.money`) para alinhar em coluna. O menor texto do sistema tem 13px, exceto os rótulos da barra inferior do celular (11px) e dos gráficos (12px).

---

## 3. Componentes

- **Botões:** formato de pílula. No hover, o preenchimento abre a partir de um ponto fora do centro. Principal em preto, secundário com contorno, perigo em vermelho.
- **Links:** sublinhado que vira fundo no hover.
- **Botões de linha:** círculos com lápis e X, com nome do item em `aria-label`. No celular têm 44px.
- **Campos:** só a linha de baixo, que engrossa em vermelho no foco. Erros aparecem escritos no fim do formulário, com `role="alert"`.
- **Janelas:** abrem a partir de uma linha vertical; no celular sobem da base. Prendem o foco, fecham com Esc e devolvem o foco a quem abriu.
- **Escala (`Scale`):** régua graduada usada em orçamentos e na distribuição de gastos. A partir de 80% surge um marcador vermelho; acima de 100% a barra inteira fica vermelha e o texto mostra quanto passou.
- **Estados vazios:** dizem o que falta e trazem o botão da próxima ação.

### 3.1. Gráficos em SVG

- **Fluxo financeiro:** curvas de receita e despesa com um marcador. Os valores do mês escolhido ficam escritos acima. Funciona com mouse, toque e setas do teclado.
- **Receitas e despesas:** barras que saem do mesmo eixo, na mesma escala.
- Os dois têm uma tabela equivalente para leitores de tela (`FlowTable`).

---

## 4. Movimento

No aplicativo o movimento é curto (até cerca de um segundo) e só acompanha a abertura da tela ou uma ação. As cenas longas ficam nas páginas públicas e seguem a rolagem:

1. faixa preta que se abre a partir da régua;
2. régua do mês percorrida por um marcador;
3. esfera de lançamentos que gira enquanto o título se separa;
4. três passos que se completam em sequência;
5. folhas empilhadas na página Sobre.

Com `prefers-reduced-motion: reduce`, as cenas ficam paradas e com o conteúdo completo. Regras para novas cenas: usar `useScrollScene`, alterar só `transform`, `clip-path` ou opacidade, e nunca deixar conteúdo dependente de uma animação que toca uma vez só.

---

## 5. Responsividade

| Largura | Comportamento |
|---|---|
| Acima de 1180px | Menu lateral fixo e conteúdo em até duas colunas |
| 769px a 1180px | Menu lateral mais estreito e seções em uma coluna |
| Até 768px | Barra inferior com quatro atalhos e "Mais" (menu de tela cheia); a tabela de lançamentos vira lista |

As telas aceitam valores de dezenas de milhões e nomes longos sem rolagem horizontal a partir de 320px.

---

## 6. Acessibilidade

- Contraste mínimo de 4,5:1 nos textos e 3:1 nos títulos grandes, nos dois temas.
- Foco visível em vermelho com afastamento do elemento.
- Escolhas de tipo e cor com botões de opção nativos, que respondem às setas.
- Sinais `+` e `−`, percentuais e textos acompanham toda informação dada por cor.
