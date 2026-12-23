// Dados em uso pelas telas. Vivem so na memoria: quem guarda e o servidor, e a memoria so muda depois que ele confirma

import { Budget, Category, FinflowData, Goal, Profile, Records, Transaction } from '../types';
import { Collection, Values, sendChange, sendClear, sendContribution, sendNew, sendProfile, sendRemoval } from './accountApi';
import { ApiError, UserError } from './errors';

const EMPTY: FinflowData = {
  profile: { name: '', email: '', theme: 'light', hasRecoveryCode: false },
  transactions: [],
  categories: [],
  budgets: [],
  goals: []
};

let data: FinflowData = EMPTY;
let isOpen = false;
// Muda a cada conta aberta ou fechada, para reconhecer respostas que chegam tarde demais
let visit = 0;
let version = 0;
const listeners = new Set<() => void>();

// Avisa as telas a cada mudanca; devolve a funcao que cancela o aviso
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getVersion(): number {
  return version;
}

function commit(next: FinflowData): void {
  data = next;
  version += 1;
  listeners.forEach(listener => listener());
}

export function openData(next: FinflowData): void {
  isOpen = true;
  visit += 1;
  commit(next);
}

// Esvazia a memoria: ao sair da conta nada dela continua no navegador
export function closeData(): void {
  isOpen = false;
  visit += 1;
  commit(EMPTY);
}

export const getProfile = (): Profile => data.profile;
export const getTransactions = (): Transaction[] => [...data.transactions];
// Em ordem alfabetica, para ser facil de achar em qualquer lista
export const getCategories = (): Category[] => [...data.categories].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
export const getBudgets = (): Budget[] => [...data.budgets];
export const getGoals = (): Goal[] => [...data.goals];

// Grava e so entao atualiza as telas. Se a pessoa saiu enquanto o servidor respondia, a resposta e descartada
async function save<T>(send: () => Promise<T>, apply: (current: FinflowData, result: T) => FinflowData): Promise<T> {
  if (!isOpen) throw new UserError('Entre de novo para continuar.');
  const started = visit;
  const result = await send();
  if (visit === started) commit(apply(data, result));
  return result;
}

export function createRecord<K extends Collection>(collection: K, values: Values<K>): Promise<Records[K]> {
  return save(
    () => sendNew(collection, values),
    (current, record) => ({ ...current, [collection]: [...current[collection], record] })
  );
}

export async function updateRecord<K extends Collection>(collection: K, id: string, changes: Partial<Values<K>>): Promise<Records[K]> {
  const existing = listOf(data, collection).find(record => record.id === id);
  if (!existing) throw new UserError('Este item não existe mais. Atualize a página.');
  return save(
    () => sendChange(collection, { ...existing, ...changes }),
    (current, record) => replaceRecord(current, collection, record)
  );
}

// Se o item ja foi apagado em outro aparelho, o resultado e o que a pessoa queria
async function sendRemovalOnce(collection: Collection, id: string): Promise<void> {
  try {
    await sendRemoval(collection, id);
  } catch (error) {
    if (!(error instanceof ApiError && error.code === 'not_found')) throw error;
  }
}

export function removeRecord(collection: Collection, id: string): Promise<void> {
  return save(
    () => sendRemovalOnce(collection, id),
    current => {
      const next = { ...current, [collection]: listOf(current, collection).filter(record => record.id !== id) };
      // Um orcamento nao existe sem a categoria dele
      return collection === 'categories'
        ? { ...next, budgets: next.budgets.filter(budget => budget.categoryId !== id) }
        : next;
    }
  );
}

export function contributeToGoal(id: string, amount: number): Promise<Goal> {
  return save(() => sendContribution(id, amount), (current, record) => replaceRecord(current, 'goals', record));
}

function replaceRecord<K extends Collection>(current: FinflowData, collection: K, record: Records[K]): FinflowData {
  return { ...current, [collection]: listOf(current, collection).map(item => (item.id === record.id ? record : item)) };
}

// O TypeScript nao liga sozinho o nome da lista ao tipo dos itens dela
function listOf<K extends Collection>(current: FinflowData, collection: K): Array<Records[K]> {
  return current[collection] as unknown as Array<Records[K]>;
}

// Apaga transacoes, orcamentos e metas. As categorias ficam
export function clearRecords(): Promise<void> {
  return save(sendClear, current => ({ ...current, transactions: [], budgets: [], goals: [] }));
}

export function saveProfile(changes: Partial<Profile>): Promise<Profile> {
  const profile = { ...data.profile, ...changes };
  return save(() => sendProfile(profile), (current, result) => ({ ...current, profile: result }));
}

// O servidor acabou de criar o codigo; aqui so a tela fica sabendo
export function markRecoveryCode(): void {
  commit({ ...data, profile: { ...data.profile, hasRecoveryCode: true } });
}
