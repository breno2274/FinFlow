// Extrato em CSV para planilhas

import { Transaction, Category } from '../types';
import { formatDate, getTodayISO } from './dates';
import { downloadFile } from './download';

// O Excel executa como formula o texto que comeca com estes sinais. O apostrofo faz ele tratar como texto
const FORMULA_START = /^[=+\-@\t\r]/;

function toCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Monta a planilha com delimitador compativel com o Excel em portugues
export function buildTransactionsCSV(transactions: Transaction[], categories: Category[]): string {
  const catMap = new Map(categories.map(c => [c.id, c.name]));
  const header = ['Data', 'Descricao', 'Categoria', 'Tipo', 'Valor (R$)', 'Notas'].join(';');

  const rows = transactions.map(t => [
    formatDate(t.date, 'full'),
    t.description,
    catMap.get(t.categoryId) || 'Sem categoria',
    t.type === 'receita' ? 'Receita' : 'Despesa',
    t.amount.toFixed(2).replace('.', ','),
    t.notes || ''
  ].map(toCell).join(';'));

  // A marca no comeco faz o Excel reconhecer os acentos
  return '\uFEFF' + [header, ...rows].join('\r\n');
}

export function exportTransactionsToCSV(transactions: Transaction[], categories: Category[]): void {
  downloadFile(`finflow-extrato-${getTodayISO()}.csv`, buildTransactionsCSV(transactions, categories), 'text/csv;charset=utf-8;');
}
