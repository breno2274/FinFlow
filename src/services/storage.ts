// Dados em uso pelas telas. Vivem na memoria: quem grava de verdade e o repositorio aberto
// (navegador na demonstracao, servidor na conta), e a memoria so muda depois que ele confirma

import { Budget, Category, FinanceData, FinflowData, Goal, Profile, Records, Transaction } from '../types';
import { UserError } from './errors';
import { Collection, Repository, Values } from './repository';

const EMPTY: FinflowData = {
  profile: { name: '', theme: 'light' },
  transactions: [],
  categories: [],
  budgets: [],
  goals: []
};

let data: FinflowData = EMPTY;
let repository: Repository | null = null;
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

export function openData(next: FinflowData, source: Repository): void {
  repository = source;
  commit(next);
}

// Esvazia a memoria: ao sair da conta nada dela continua no navegador
export function closeData(): void {
  repository = null;
  commit(EMPTY);
}

export const getData = (): FinflowData => data;
export const getProfile = (): Profile => data.profile;
export const getTransactions = (): Transaction[] => [...data.transactions];
export const getCategories = (): Category[] => [...data.categories];
export const getBudgets = (): Budget[] => [...data.budgets];
export const getGoals = (): Goal[] => [...data.goals];

// Grava e so entao atualiza as telas. Se a pessoa saiu enquanto o servidor respondia, a resposta e descartada
async function save<T>(write: (source: Repository) => Promise<T>, apply: (current: FinflowData, result: T) => FinflowData): Promise<T> {
  const source = repository;
  if (!source) throw new UserError('Entre de novo para continuar.');
  const result = await write(source);
  if (repository === source) commit(apply(data, result));
  return result;
}

export function createRecord<K extends Collection>(collection: K, values: Values<K>): Promise<Records[K]> {
  return save(
    source => source.create(collection, values),
    (current, record) => ({ ...current, [collection]: [...current[collection], record] })
  );
}

export async function updateRecord<K extends Collection>(collection: K, id: string, changes: Partial<Values<K>>): Promise<Records[K]> {
  const existing = listOf(data, collection).find(record => record.id === id);
  if (!existing) throw new UserError('Este registro não existe mais. Atualize a página.');
  return save(
    source => source.update(collection, { ...existing, ...changes }),
    (current, record) => replaceRecord(current, collection, record)
  );
}

export function removeRecord(collection: Collection, id: string): Promise<void> {
  return save(
    source => source.remove(collection, id),
    current => {
      const next = { ...current, [collection]: listOf(current, collection).filter(record => record.id !== id) };
      // Um orcamento nao existe sem a categoria dele
      return collection === 'categories'
        ? { ...next, budgets: next.budgets.filter(budget => budget.categoryId !== id) }
        : next;
    }
  );
}

export async function contributeToGoal(id: string, amount: number): Promise<Goal> {
  const goal = data.goals.find(g => g.id === id);
  if (!goal) throw new UserError('Esta meta não existe mais. Atualize a página.');
  return save(source => source.contribute(goal, amount), (current, record) => replaceRecord(current, 'goals', record));
}

function replaceRecord<K extends Collection>(current: FinflowData, collection: K, record: Records[K]): FinflowData {
  return { ...current, [collection]: listOf(current, collection).map(item => (item.id === record.id ? record : item)) };
}

// O TypeScript nao liga sozinho o nome da lista ao tipo dos itens dela
function listOf<K extends Collection>(current: FinflowData, collection: K): Array<Records[K]> {
  return current[collection] as unknown as Array<Records[K]>;
}

// Apaga lancamentos, orcamentos e metas. As categorias ficam
export function clearRecords(): Promise<void> {
  return save(source => source.clear(), current => ({ ...current, transactions: [], budgets: [], goals: [] }));
}

export function replaceAllData(next: FinanceData): Promise<FinanceData> {
  return save(source => source.replaceAll(next), (current, result) => ({ ...current, ...result }));
}

export function saveProfile(changes: Partial<Profile>): Promise<Profile> {
  const profile = { ...data.profile, ...changes };
  return save(source => source.saveProfile(profile), (current, result) => ({ ...current, profile: result }));
}
