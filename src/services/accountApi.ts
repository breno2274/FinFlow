// Dados da conta no servidor. Aqui os formatos do site e da API sao convertidos um no outro

import { Budget, Category, FinflowData, Goal, Profile, Records, Transaction } from '../types';
import { request } from './api';

export type Collection = keyof Records;
export type Values<K extends Collection> = Omit<Records[K], 'id'>;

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

const write = <K extends Collection>(collection: K, record: Values<K>): unknown =>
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

export const sendNew = async <K extends Collection>(collection: K, values: Values<K>): Promise<Records[K]> =>
  read(collection, await request('POST', `/${collection}`, { body: write(collection, values) }));

export const sendChange = async <K extends Collection>(collection: K, record: Records[K]): Promise<Records[K]> =>
  read(collection, await request('PUT', `/${collection}/${record.id}`, { body: write(collection, record as unknown as Values<K>) }));

export const sendRemoval = (collection: Collection, id: string): Promise<void> => request('DELETE', `/${collection}/${id}`);

export const sendContribution = async (goalId: string, amount: number): Promise<Goal> =>
  read('goals', await request('POST', `/goals/${goalId}/contributions`, { body: { amountCents: toCents(amount) } }));

export const sendClear = (): Promise<void> => request('POST', '/data/clear');

export const sendProfile = ({ name, theme }: Profile): Promise<Profile> =>
  request('PUT', '/account/profile', { body: { name, theme } });
