// Funcoes de formatacao monetaria, percentual e sanitizacao textual

// Formata valores numericos no padrao de moeda brasileira (R$)
export function formatCurrency(value: number | string, currency = 'BRL'): string {
  const numericValue = typeof value === 'number' ? value : Number(value) || 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numericValue);
}

// Converte um valor numerico em string percentual arredondada (exemplo: 75%)
export function formatPercent(value: number | string, isDecimal = false): string {
  const num = Number(value) || 0;
  const pct = isDecimal ? num * 100 : num;
  return `${Math.round(pct)}%`;
}

// Ponto separa milhares e virgula separa centavos; o ponto antes de um ou dois digitos tambem vale como centavos
const WITH_COMMA = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{0,2})?$/;
const WITH_DOT = /^\d+\.\d{0,2}$/;

// Le um valor como as pessoas escrevem: 1234,56, 1.234,56, 1234.56 ou R$ 50. Devolve nulo se nao entender
export function parseAmount(text: string): number | null {
  const clean = text.replace(/R\$|\s/g, '');
  if (WITH_COMMA.test(clean)) return Number(clean.replace(/\./g, '').replace(',', '.'));
  return WITH_DOT.test(clean) ? Number(clean) : null;
}

// Valor ja salvo, no formato do campo de edicao: 1234,50
export function toAmountInput(value: number): string {
  return value.toFixed(2).replace('.', ',');
}
