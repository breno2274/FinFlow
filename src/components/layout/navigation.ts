// Rotas internas usadas pela barra lateral, pelo menu de tela cheia e pelos atalhos do celular

import { IconName } from '../common/Icon';

export const APP_LINKS: Array<{ label: string; route: string; icon: IconName }> = [
  { label: 'Visão geral', route: '#/dashboard', icon: 'painel' },
  { label: 'Transações', route: '#/transacoes', icon: 'transacoes' },
  { label: 'Orçamentos e metas', route: '#/orcamentos', icon: 'metas' },
  { label: 'Relatórios', route: '#/relatorios', icon: 'relatorios' },
  { label: 'Categorias', route: '#/categorias', icon: 'categorias' },
  { label: 'Configurações', route: '#/configuracoes', icon: 'ajustes' }
];

export const PUBLIC_LINKS = [
  { label: 'Início', route: '#/' },
  { label: 'Recursos', route: '#recursos' },
  { label: 'Sobre', route: '#/sobre' },
  { label: 'Entrar', route: '#/login' },
  { label: 'Painel', route: '#/dashboard' }
];
