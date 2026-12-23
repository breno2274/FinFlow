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

// Somar centavos com virgula deixa sobras (0,1 + 0,2 da 0,30000000000000004). O "+ 0" evita o zero negativo, que apareceria como -R$ 0,00
export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100 + 0;
}

// Porcentagem para mostrar na tela. So diz 100% quando os valores sao iguais: 99,6% nao e o total, e 100,4% ja passou dele
export function percentOf(part: number, total: number): number {
  if (total <= 0) return 0;
  const percentage = Math.round((part / total) * 100);
  const difference = roundMoney(part - total);
  if (difference < 0) return Math.min(99, percentage);
  return difference > 0 ? Math.max(101, percentage) : 100;
}

// Para comparar textos sem ligar para acentos, maiusculas e espacos nas pontas
export function toSearchText(text: string): string {
  return text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
