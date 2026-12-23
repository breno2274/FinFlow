// Contrato entre as telas e o lugar onde os dados sao guardados

import { FinanceData, Goal, Profile, Records } from '../types';

export type Collection = keyof Records;
export type Values<K extends Collection> = Omit<Records[K], 'id'>;

export interface Repository {
  create<K extends Collection>(collection: K, values: Values<K>): Promise<Records[K]>;
  update<K extends Collection>(collection: K, record: Records[K]): Promise<Records[K]>;
  remove(collection: Collection, id: string): Promise<void>;
  contribute(goal: Goal, amount: number): Promise<Goal>;
  clear(): Promise<void>;
  replaceAll(data: FinanceData): Promise<FinanceData>;
  saveProfile(profile: Profile): Promise<Profile>;
}
