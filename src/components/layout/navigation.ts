// Rotas internas usadas pela barra lateral, pelo menu de tela cheia e pelos atalhos do celular

export const APP_LINKS = [
  { label: 'Visão geral', route: '#/dashboard' },
  { label: 'Transações', route: '#/transacoes' },
  { label: 'Orçamentos e metas', route: '#/orcamentos' },
  { label: 'Relatórios', route: '#/relatorios' },
  { label: 'Categorias', route: '#/categorias' },
  { label: 'Configurações', route: '#/configuracoes' }
];

// Quem ja entrou ve o caminho para a propria conta no lugar de entrada e cadastro
export const getPublicLinks = (isSignedIn: boolean) => [
  { label: 'Início', route: '#/' },
  { label: 'Recursos', route: '#recursos' },
  { label: 'Sobre', route: '#/sobre' },
  ...(isSignedIn
    ? [{ label: 'Minha conta', route: '#/dashboard' }]
    : [{ label: 'Entrar', route: '#/login' }, { label: 'Criar conta', route: '#/criar-conta' }])
];
