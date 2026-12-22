# Guia de UX/UI e Design System — Finflow

**Autor:** Breno dos Santos Santana  
**Projeto:** Finflow

---

## 1. Ideia central

O Finflow se organiza em volta de uma **régua vertical**. Ela vem do razonete, o "T" da contabilidade: o que sai fica de um lado, o que entra fica do outro. No painel e nos relatórios ela é o eixo de onde saem as barras; nas páginas públicas ela cruza o texto grande.

### 1.1. Cores

A paleta é a original do Finflow: verde-água e menta.

| Token | Tema claro | Tema escuro | Papel |
|---|---|---|---|
| `--paper` | `#F4F8F6` | `#111817` | Fundo |
| `--surface` | `#FFFFFF` | `#182221` | Menu, quadros do painel e janelas |
| `--ink` | `#17212B` | `#F1F6F5` | Texto e linhas fortes |
| `--mist` | `#DDF3EE` | `#22322F` | Faixa do saldo, item ativo e blocos de apoio |
| `--grey` | `#52625F` | `#9DB3AF` | Texto secundário |
| `--line` | `#CBDAD6` | `#344A46` | Divisores |
| `--teal` | `#76B8B2` | `#76B8B2` | Botão principal |
| `--accent` | `#4D9690` | `#76B8B2` | Foco, escalas e marcadores |
| `--gain` | `#329B76` | `#329B76` | Receitas |
| `--red` | `#D96868` | `#D96868` | Despesas e exclusão |
| `--amber` | `#E5A83B` | `#E5A83B` | Orçamento a partir de 80% |

As cores de receita, despesa e atenção não têm contraste suficiente para textos pequenos no fundo claro. Por isso cada uma tem uma versão `-ink` (`--gain-ink`, `--red-ink`, `--amber-ink`, `--accent-ink`), usada só em texto. Texto sobre verde-água, coral ou âmbar é sempre escuro (`--on-color`).

A classe `.inverted` destaca um bloco: azul-petróleo escuro no tema claro, menta no escuro. Ela marca a economia líquida, a meta concluída e a faixa da página inicial.

As categorias usam as cores salvas pelo usuário, em pontos e anéis.

---

## 2. Tipografia

Uma família só, **Host Grotesk**, servida em `public/fonts/`. Títulos em peso 500, com espaçamento negativo e entrelinha curta. Nas páginas públicas eles são grandes e quebrados em degraus dos dois lados da régua; no aplicativo ocupam uma linha, para os dados aparecerem primeiro. Valores usam algarismos de mesma largura (`.money`) para alinhar em coluna. O menor texto do sistema tem 13px, exceto os rótulos da barra inferior do celular (11px) e dos gráficos (12px).

---

## 3. Componentes

- **Botões:** formato de pílula. No hover, o preenchimento abre a partir de um ponto fora do centro. Principal em verde-água, secundário com contorno, perigo em coral.
- **Links:** sublinhado que vira fundo no hover.
- **Botões de linha:** círculos com lápis e X, com nome do item em `aria-label`. No celular têm 44px.
- **Campos:** só a linha de baixo, que engrossa em verde-água no foco. Erros aparecem escritos no fim do formulário, com `role="alert"`.
- **Janelas:** abrem a partir de uma linha vertical; no celular sobem da base. Prendem o foco, fecham com Esc e devolvem o foco a quem abriu.
- **Escala (`Scale`):** régua graduada usada em orçamentos e na distribuição de gastos. A partir de 80% surge um marcador âmbar; a partir de 100% a barra inteira fica coral e o texto mostra quanto passou.
- **Estados vazios:** dizem o que falta e trazem o botão da próxima ação.

### 3.1. Painel

1. **Faixa do saldo:** saldo do período, diferença em reais para o mês anterior e o razonete com despesas e receitas na mesma escala.
2. **Fluxo financeiro e orçamentos do mês:** os quatro limites mais usados aparecem primeiro.
3. **Transações recentes e metas.**

O painel abre no mês mais recente com lançamentos, entre os últimos seis. Quando não é o mês atual, a frase abaixo da saudação avisa. Depois que a pessoa escolhe um período, a escolha vale até ela sair da tela.

### 3.2. Gráficos em SVG

- **Fluxo financeiro:** curvas de receita e despesa com um marcador, que começa no mês filtrado. Os valores do mês escolhido ficam escritos acima. Funciona com mouse, toque e setas do teclado.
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
| 769px a 1180px | Menu lateral mais estreito e seções em uma coluna; no painel, orçamentos e metas dividem a linha |
| Até 768px | Barra inferior com quatro atalhos e "Mais" (menu de tela cheia); a tabela de lançamentos vira lista |

As telas aceitam valores de dezenas de milhões e nomes longos sem rolagem horizontal a partir de 320px.

---

## 6. Acessibilidade

- Contraste mínimo de 4,5:1 nos textos e 3:1 nos títulos grandes, nos dois temas.
- Foco visível em verde-água com afastamento do elemento.
- Escolhas de tipo e cor com botões de opção nativos, que respondem às setas.
- Sinais `+` e `−`, percentuais e textos acompanham toda informação dada por cor.
