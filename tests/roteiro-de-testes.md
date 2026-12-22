# Roteiro de Testes e Critérios de Aceitação — Finflow

**Projeto:** Finflow  
**Autor:** Breno dos Santos Santana  
**Ambiente de Execução:** Navegador Web (Google Chrome e Mozilla Firefox)  
**Data da Validação:** 22 de Dezembro de 2026

---

## 1. Matriz de Cenários de Teste

| ID | Cenário de Teste | Procedimento de Verificação | Resultado Esperado | Status da Validação |
|---|---|---|---|---|
| **CT-01** | **Abertura da Landing Page** | Acessar a raiz da aplicação (`#/`) e rolar até o fim. | Abertura, faixa preta, recursos, régua do mês, esfera, passos, perguntas e rodapé aparecem completos, com links funcionais. | **Aprovado** |
| **CT-02** | **Navegação SPA sem recarga** | Clicar nos itens da barra lateral (Dashboard, Transações, Orçamentos, Relatórios, Categorias, Configurações). | A tela ativa atualiza instantaneamente, alterando o hash da URL e o estado visual ativo no menu. | **Aprovado** |
| **CT-03** | **Criação de Transação (Receita/Despesa)** | Clicar em "+ Nova transação", preencher descrição, valor, data e categoria e submeter. | A transação aparece na lista de transações recentes e os cards de saldo e totais recalculam fluidamente sem interrupções de toast. | **Aprovado** |
| **CT-04** | **Validação de Formulário** | Tentar salvar transação sem descrição ou com valor 0. | O formulário bloqueia o envio e exibe mensagens de erro em vermelho nos campos obrigatórios. | **Aprovado** |
| **CT-05** | **Edição de Transação** | Clicar em "Editar" em uma linha existente, alterar o valor e salvar. | O valor atualizado é refletido na tabela e nos gráficos imediatamente. | **Aprovado** |
| **CT-06** | **Exclusão de Transação com Confirmação** | Clicar em "Excluir" em uma transação. | Abre modal de confirmação. Ao confirmar, o item é removido e o saldo recalculado. | **Aprovado** |
| **CT-07** | **Busca e Filtros em Tempo Real** | Digitar um termo no campo de pesquisa da lista de transações e alternar filtros de tipo. | A tabela filtra dinamicamente exibindo apenas as transações correspondentes. | **Aprovado** |
| **CT-08** | **Paginação da Tabela** | Navegar entre páginas numéricas na tabela de movimentações. | A fatia de registros exibida muda corretamente respeitando o limite por página. | **Aprovado** |
| **CT-09** | **Cálculo de Orçamentos e Alertas** | Verificar consumo de categorias com limite estipulado em `#/orcamentos`. | A escala preenche proporcionalmente; a partir de 80% surge o marcador âmbar com "Atenção" e a partir de 100% a barra fica coral com o valor excedido. | **Aprovado** |
| **CT-10** | **Metas e Aportes** | Clicar em "Adicionar aporte" em uma meta existente e informar um valor. | O valor acumulado aumenta e o anel avança. Ao chegar a 100%, o cartão da meta inverte as cores. | **Aprovado** |
| **CT-11** | **Consistência dos Relatórios** | Acessar `#/relatorios` e alternar períodos (3, 6 ou 12 meses). | Gráficos SVG e distribuição de despesas por categoria refletem os totais matematicamente exatos. | **Aprovado** |
| **CT-12** | **Integridade de Categorias em Uso** | Tentar excluir uma categoria vinculada a transações ativas. | O sistema impede a exclusão direta e abre modal orientando a reclassificação dos registros vinculados. | **Aprovado** |
| **CT-13** | **Persistência ao Recarregar a Página** | Cadastrar novos registros e pressionar `F5` / Recarregar no navegador. | Todos os dados permanecem intactos graças à persistência no `LocalStorage`. | **Aprovado** |
| **CT-14** | **Exportação de Backup JSON** | Clicar em "Exportar backup (.json)" em `#/configuracoes`. | O navegador realiza o download do arquivo estruturado com versão do esquema `1.0.0`. | **Aprovado** |
| **CT-15** | **Importação com Validação de JSON** | Importar arquivo JSON corrompido ou sem os nós obrigatórios. | O validador rejeita a operação com mensagem de erro clara sem sobrescrever os dados atuais. | **Aprovado** |
| **CT-16** | **Restauração de Dados de Demonstração** | Clicar em "Restaurar dados de demonstração" e confirmar. | O sistema repovoa as transações e metas padrão de demonstração do Finflow. | **Aprovado** |
| **CT-17** | **Acessibilidade e Navegação por Teclado** | Navegar com `Tab`, abrir e fechar janelas, usar as setas no gráfico. | Foco sempre visível e preso na janela aberta, `Esc` fecha e o foco volta ao botão de origem; `Enter` salva o formulário. | **Aprovado** |
| **CT-18** | **Responsividade Mobile (até 768px)** | Reduzir a largura da janela para simular celular, até 320px. | A barra lateral dá lugar à barra inferior com menu "Mais", a tabela vira lista e não há rolagem horizontal. | **Aprovado** |
| **CT-19** | **Integridade de Recursos** | Abrir a build em uma subpasta, como no GitHub Pages, e inspecionar a rede. | Fonte e símbolo da marca retornam HTTP 200 e não há pedidos a outros servidores. | **Aprovado** |
| **CT-20** | **Console sem Erros** | Inspecionar a aba Console das Ferramentas de Desenvolvedor. | Zero erros de sintaxe ou exceções não tratadas durante todos os fluxos. | **Aprovado** |
| **CT-21** | **Botões e Ações de Linha** | Passar o mouse, focar e clicar nos botões principais e nos de "Editar" e "Excluir". | O preenchimento abre no hover, o foco aparece em verde-água e cada botão de linha anuncia o nome do item. | **Aprovado** |
| **CT-22** | **Navegação do Logotipo** | Em qualquer tela interna, clicar no logotipo Finflow. | A navegação retorna para a Landing Page (`#/`). | **Aprovado** |
| **CT-23** | **Símbolos de Ação (Lápis e X)** | Inspecionar os botões "Editar" e "Excluir" em Categorias, Transações e Orçamentos/Metas. | Exibem ícones SVG de traço fino, na cor do texto. | **Aprovado** |
| **CT-24** | **Símbolos Gráficos Isolados no Rodapé** | Inspecionar a seção de autoria no rodapé das páginas pública e interna. | Exibe exclusivamente os símbolos vetoriais em SVG do GitHub e do LinkedIn, sem textos auxiliares redundantes. | **Aprovado** |
| **CT-25** | **Tela Sobre o Finflow (`#/sobre`)** | Clicar em "Sobre" no menu ou "Saiba mais" na Landing Page. | Carrega a apresentação, as folhas empilhadas, a lista de funcionalidades, as tecnologias e a autoria. | **Aprovado** |
| **CT-26** | **Recarga com a Página Rolada** | Rolar a Landing Page e a tela Sobre até pontos diferentes e recarregar. | A página volta ao mesmo ponto, com o conteúdo visível. | **Aprovado** |
| **CT-27** | **Movimento Reduzido** | Ativar a preferência no sistema e abrir a Landing Page. | Nenhuma animação roda e todas as seções aparecem completas. | **Aprovado** |
| **CT-28** | **Dados de Versões Anteriores** | Gravar dados na versão antiga e abrir a nova com o mesmo armazenamento. | Lançamentos, metas, orçamentos e preferências iguais; CSV e backup JSON idênticos aos da versão antiga. | **Aprovado** |
| **CT-29** | **Clique Duplo ao Abrir Janela** | Dar um clique duplo em "Nova transação". | A janela abre e permanece aberta. | **Aprovado** |
| **CT-30** | **Mês de Abertura do Painel** | Abrir o painel em um mês sem lançamentos e depois registrar um lançamento nele. | O painel abre no último mês com dados e avisa abaixo da saudação; após o registro passa para o mês atual. | **Aprovado** |
| **CT-31** | **Período do Painel** | Trocar o mês no seletor, incluindo um mês vazio e "Todas as transações". | Saldo, comparação, orçamentos e marcador do gráfico acompanham o período. | **Aprovado** |
