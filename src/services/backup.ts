// Backup em JSON: exporta, confere e conserta o que da para consertar em arquivos de versoes antigas

import { Budget, Category, FinanceData, FinflowData, Goal, Transaction, TransactionType } from '../types';
import { UserError } from './errors';

export const SCHEMA_VERSION = '3.0.0';

// O e-mail da conta fica de fora: o arquivo pode ir parar em qualquer lugar
export function buildBackup({ profile, ...data }: FinflowData): string {
  return JSON.stringify({
    app: 'Finflow',
    schemaVersion: SCHEMA_VERSION,
    exportDate: new Date().toISOString(),
    preferences: { userName: profile.name },
    ...data
  }, null, 2);
}

type Row = Record<string, unknown>;

const INVALID_FILE = 'O arquivo escolhido não é um backup do Finflow.';
const FALLBACK_COLOR = '#76B8B2';
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function readList(source: Row, key: string, isRequired = false): Row[] {
  const list = source[key];
  if (list === undefined && !isRequired) return [];
  if (!Array.isArray(list) || !list.every(row => typeof row === 'object' && row !== null)) throw new UserError(INVALID_FILE);
  return list as Row[];
}

// Troca caracteres de controle por espaco e corta o que passa do limite
function readText(value: unknown, maxLength: number, keepLines = false): string {
  const text = typeof value === 'string' ? value : '';
  const clean = text.replace(keepLines ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g : /[\u0000-\u001F\u007F-\u009F]/g, ' ');
  return clean.trim().slice(0, maxLength).trim();
}

function readType(value: unknown): TransactionType {
  if (value === 'receita' || value === 'despesa') return value;
  throw new UserError(INVALID_FILE);
}

function readAmount(value: unknown, what: string, minimum = 0.01): number {
  const amount = Math.round(Number(value) * 100) / 100;
  if (!Number.isFinite(amount) || amount < minimum) throw new UserError(`O backup tem ${what} com valor inválido.`);
  return amount;
}

// Versoes antigas aceitavam cores com 3 digitos
function readColor(value: unknown): string {
  const color = typeof value === 'string' ? value.trim() : '';
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(color)) return `#${[...color.slice(1)].map(c => c + c).join('')}`.toUpperCase();
  return FALLBACK_COLOR;
}

export function parseBackup(json: string): FinanceData {
  let source: Row;
  try {
    source = JSON.parse(json);
  } catch {
    throw new UserError(INVALID_FILE);
  }
  if (typeof source !== 'object' || source === null) throw new UserError(INVALID_FILE);

  const categories: Category[] = [];
  // Liga cada identificador do arquivo a categoria que ficou no lugar dele
  const byId = new Map<string, Category>();

  const addCategory = (id: string, name: string, type: TransactionType, color: string): Category => {
    const same = categories.find(c => c.type === type && c.name.toLowerCase() === name.toLowerCase());
    if (same) return same;
    const category = { id, name, type, color };
    categories.push(category);
    return category;
  };

  // Registros sem categoria valida, ou de tipo diferente dela, vao para uma categoria propria
  const findCategory = (id: unknown, type: TransactionType): Category => {
    const category = byId.get(String(id));
    return category?.type === type ? category : addCategory(`sem-categoria-${type}`, 'Sem categoria', type, FALLBACK_COLOR);
  };

  for (const row of readList(source, 'categories', true)) {
    const name = readText(row.name, 60) || 'Sem nome';
    byId.set(String(row.id), addCategory(String(row.id), name, readType(row.type), readColor(row.color)));
  }

  const transactions = readList(source, 'transactions', true).map((row, i): Transaction => {
    const type = readType(row.type);
    if (typeof row.date !== 'string' || !DATE.test(row.date)) throw new UserError('O backup tem uma transação com data inválida.');
    return {
      id: `tx-${String(i).padStart(6, '0')}`,
      description: readText(row.description, 120) || 'Sem descrição',
      amount: readAmount(row.amount, 'uma transação'),
      type,
      categoryId: findCategory(row.categoryId, type).id,
      date: row.date,
      notes: readText(row.notes, 500, true) || undefined
    };
  });

  // Orcamentos de categorias apagadas somem; de dois para o mesmo mes, vale o ultimo
  const budgets = new Map<string, Budget>();
  for (const row of readList(source, 'budgets')) {
    const category = byId.get(String(row.categoryId));
    if (category?.type !== 'despesa') continue;
    if (typeof row.monthKey !== 'string' || !MONTH.test(row.monthKey)) throw new UserError('O backup tem um orçamento com mês inválido.');
    const key = `${category.id}|${row.monthKey}`;
    budgets.set(key, {
      id: `bg-${key}`,
      categoryId: category.id,
      limitAmount: readAmount(row.limitAmount, 'um orçamento'),
      monthKey: row.monthKey
    });
  }

  const goals = readList(source, 'goals').map((row, i): Goal => ({
    id: `goal-${String(i).padStart(4, '0')}`,
    name: readText(row.name, 80) || 'Sem nome',
    targetAmount: readAmount(row.targetAmount, 'uma meta'),
    currentAmount: readAmount(row.currentAmount ?? 0, 'uma meta', 0),
    targetDate: typeof row.targetDate === 'string' && DATE.test(row.targetDate) ? row.targetDate : '',
    color: readColor(row.color)
  }));

  return { categories, transactions, budgets: [...budgets.values()], goals };
}
