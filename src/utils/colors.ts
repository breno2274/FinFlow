// Paleta de categorias e metas e traducao das cores gravadas por versoes anteriores

export const PALETTE = [
  { value: '#2F8F5B', name: 'Verde' },
  { value: '#2B7391', name: 'Petróleo' },
  { value: '#1F958A', name: 'Turquesa' },
  { value: '#3B6FD4', name: 'Azul' },
  { value: '#7A9A32', name: 'Oliva' },
  { value: '#C27F12', name: 'Ocre' },
  { value: '#D33A2E', name: 'Vermelho' },
  { value: '#8A55D6', name: 'Violeta' }
];

// A cor salva pelo usuario nunca e regravada: a troca acontece apenas na hora de exibir
const LEGACY_COLORS: Record<string, string> = {
  '#329B76': '#2F8F5B',
  '#4D9690': '#2B7391',
  '#76B8B2': '#1F958A',
  '#6E9BD9': '#3B6FD4',
  '#A9DDBA': '#7A9A32',
  '#E5A83B': '#C27F12',
  '#D96868': '#D33A2E',
  '#9B51E0': '#8A55D6'
};

export function displayColor(color?: string): string {
  if (!color) return PALETTE[0].value;
  return LEGACY_COLORS[color.toUpperCase()] || color;
}
