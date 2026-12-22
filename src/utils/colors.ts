// Paleta de categorias e metas

export const PALETTE = [
  { value: '#329B76', name: 'Verde' },
  { value: '#4D9690', name: 'Verde-petróleo' },
  { value: '#76B8B2', name: 'Verde-água' },
  { value: '#6E9BD9', name: 'Azul' },
  { value: '#A9DDBA', name: 'Verde-claro' },
  { value: '#E5A83B', name: 'Âmbar' },
  { value: '#D96868', name: 'Coral' },
  { value: '#9B51E0', name: 'Violeta' }
];

// Backups podem trazer registros sem cor ou com o codigo em letras minusculas
export function displayColor(color?: string): string {
  return color ? color.toUpperCase() : PALETTE[0].value;
}
