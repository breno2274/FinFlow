// Demonstracao: tudo fica no LocalStorage deste navegador e nada e enviado para o servidor

import { FinanceData, FinflowData } from '../types';
import { getCurrentMonthKey } from '../utils/dates';
import { getSavedTheme } from '../utils/theme';
import { createDemoData } from './demoData';
import { Repository } from './repository';
import { getData, subscribe } from './storage';

const KEY = 'finflow_demo';

interface SavedDemo {
  data: FinflowData;
  createdIn: string;
  isChanged: boolean;
}

function read(): SavedDemo | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return Array.isArray(saved?.data?.transactions) ? saved : null;
  } catch {
    return null;
  }
}

function write(saved: SavedDemo): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Navegacao privada ou armazenamento cheio: a demonstracao segue so na memoria
  }
}

// Abre a demonstracao salva. Exemplos intocados de um mes anterior sao refeitos para o mes atual
export function loadDemo(): FinflowData {
  const saved = read();
  if (saved && (saved.isChanged || saved.createdIn === getCurrentMonthKey())) return saved.data;
  return resetDemo();
}

export function resetDemo(): FinflowData {
  const demo = createDemoData();
  const data = { ...demo, profile: { ...demo.profile, theme: getSavedTheme() } };
  write({ data, createdIn: getCurrentMonthKey(), isChanged: false });
  return data;
}

// Lancamentos que a pessoa fez na demonstracao e pode querer levar para a conta
export function readOwnDemoData(): FinanceData | null {
  const saved = read();
  return saved?.isChanged ? saved.data : null;
}

export function forgetDemo(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento nao ha o que apagar
  }
}

// Grava a cada mudanca. Devolve a funcao que para de gravar, usada ao sair da demonstracao
export function keepDemoSaved(): () => void {
  return subscribe(() => write({ data: getData(), createdIn: getCurrentMonthKey(), isChanged: true }));
}

// O horario no comeco faz a ordem alfabetica dos identificadores ser a ordem de criacao
const newId = (): string => `${Date.now().toString(36)}-${crypto.randomUUID()}`;

export const localRepository: Repository = {
  create: async (_collection, values) => ({ ...values, id: newId() }) as never,
  update: async (_collection, record) => record,
  remove: async () => {},
  contribute: async (goal, amount) => ({
    ...goal,
    currentAmount: Math.round((goal.currentAmount + amount) * 100) / 100
  }),
  clear: async () => {},
  replaceAll: async data => data,
  saveProfile: async profile => profile
};
