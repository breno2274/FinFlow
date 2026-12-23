// Regras de negocio para metas de economia, aportes financeiros e acompanhamento de progresso

import { Goal } from '../types';
import { contributeToGoal, createRecord, getGoals, removeRecord, updateRecord } from './storage';

// Lista todas as metas de economia cadastradas
export function listGoals(): Goal[] {
  return getGoals();
}

// Cria uma nova meta de economia com prazo e valor pretendido
export function createGoal(data: Omit<Goal, 'id'>): Promise<Goal> {
  return createRecord('goals', data);
}

// Atualiza o objetivo, prazo ou valor de uma meta
export function updateGoal(id: string, data: Partial<Omit<Goal, 'id'>>): Promise<Goal> {
  return updateRecord('goals', id, data);
}

// Remove uma meta de economia
export function deleteGoal(id: string): Promise<void> {
  return removeRecord('goals', id);
}

// Soma um aporte ao valor ja guardado. Na conta quem soma e o servidor
export function addGoalContribution(id: string, amount: number): Promise<Goal> {
  return contributeToGoal(id, amount);
}
