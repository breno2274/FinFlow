// Conta: os dados ficam no servidor. Aqui os formatos do site e da API sao convertidos um no outro

import { Budget, Category, FinanceData, FinflowData, Goal, Profile, Records, Transaction } from '../types';
import { request } from './api';
import { Collection, Repository } from './repository';

// O servidor so trabalha com centavos inteiros
const toCents = (amount: number): number => Math.round(amount * 100);
const fromCents = (cents: number): number => cents / 100;

type ApiTransaction = Omit<Transaction, 'amount' | 'notes'> & { amountCents: number; notes: string | null };
type ApiBudget = { id: string; categoryId: string; limitCents: number; month: string };
type ApiGoal = { id: string; name: string; targetCents: number; currentCents: number; targetDate: string | null; color: string };

export interface ApiData {
  profile: Profile;
  categories: Category[];
  transactions: ApiTransaction[];
  budgets: ApiBudget[];
  goals: ApiGoal[];
}

const readers = {
  categories: (row: Category): Category => row,
  transactions: ({ amountCents, notes, ...row }: ApiTransaction): Transaction => ({
    ...row,
    amount: fromCents(amountCents),
    notes: notes ?? undefined
  }),
  budgets: ({ limitCents, month, ...row }: ApiBudget): Budget => ({ ...row, limitAmount: fromCents(limitCents), monthKey: month }),
  goals: ({ targetCents, currentCents, targetDate, ...row }: ApiGoal): Goal => ({
    ...row,
    targetAmount: fromCents(targetCents),
    currentAmount: fromCents(currentCents),
    targetDate: targetDate ?? ''
  })
};

// Campo por campo: o servidor recusa qualquer propriedade que nao espera
const writers = {
  categories: ({ name, type, color }: Category) => ({ name, type, color }),
  transactions: ({ description, amount, type, categoryId, date, notes }: Transaction) => ({
    description,
    amountCents: toCents(amount),
    type,
    categoryId,
    date,
    notes: notes || null
  }),
  budgets: ({ categoryId, limitAmount, monthKey }: Budget) => ({ categoryId, limitCents: toCents(limitAmount), month: monthKey }),
  goals: ({ name, targetAmount, currentAmount, targetDate, color }: Goal) => ({
    name,
    targetCents: toCents(targetAmount),
    currentCents: toCents(currentAmount),
    targetDate: targetDate || null,
    color
  })
};

const read = <K extends Collection>(collection: K, row: unknown): Records[K] =>
  (readers[collection] as (row: unknown) => Records[K])(row);

const write = <K extends Collection>(collection: K, record: Omit<Records[K], 'id'>): unknown =>
  (writers[collection] as (record: unknown) => unknown)(record);

export function readData(data: ApiData): FinflowData {
  return {
    profile: data.profile,
    categories: data.categories.map(readers.categories),
    transactions: data.transactions.map(readers.transactions),
    budgets: data.budgets.map(readers.budgets),
    goals: data.goals.map(readers.goals)
  };
}

export const remoteRepository: Repository = {
  create: async (collection, values) =>
    read(collection, await request('POST', `/${collection}`, { body: write(collection, values) })),
  update: async (collection, record) =>
    read(collection, await request('PUT', `/${collection}/${record.id}`, { body: write(collection, record) })),
  remove: (collection, id) => request('DELETE', `/${collection}/${id}`),
  contribute: async (goal, amount) =>
    read('goals', await request('POST', `/goals/${goal.id}/contributions`, { body: { amountCents: toCents(amount) } })),
  clear: () => request('POST', '/data/clear'),
  replaceAll: async (data: FinanceData) => {
    const { profile: _profile, ...saved } = readData(await request<ApiData>('POST', '/data/import', {
      body: {
        categories: data.categories.map(row => ({ id: row.id, ...writers.categories(row) })),
        transactions: data.transactions.map(writers.transactions),
        budgets: data.budgets.map(writers.budgets),
        goals: data.goals.map(writers.goals)
      }
    }));
    return saved;
  },
  saveProfile: ({ name, theme }) => request<Profile>('PUT', '/account/profile', { body: { name, theme } })
};
