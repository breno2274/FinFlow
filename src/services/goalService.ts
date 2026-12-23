// Regras de negocio para metas de economia, aportes financeiros e acompanhamento de progresso

import { Goal } from '../types';
import { percentOf } from '../utils/format';
import { contributeToGoal, createRecord, getGoals, removeRecord, updateRecord } from './storage';

// Lista todas as metas de economia cadastradas
export function listGoals(): Goal[] {
  return getGoals();
}

// Quanto da meta ja foi guardado. So esta concluida quando nao falta nenhum centavo
export function getGoalProgress(goal: Goal): { percentage: number; isDone: boolean } {
  const percentage = Math.min(100, percentOf(goal.currentAmount, goal.targetAmount));
  return { percentage, isDone: percentage === 100 };
}

// Quanto falta somando todas as metas. O que sobra em uma nao completa a outra
export function getGoalsProgress(): number {
  const goals = getGoals();
  const saved = goals.reduce((sum, goal) => sum + Math.min(goal.currentAmount, goal.targetAmount), 0);
  return percentOf(saved, goals.reduce((sum, goal) => sum + goal.targetAmount, 0));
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

// Soma um aporte ao valor ja guardado. Quem soma e o servidor
export function addGoalContribution(id: string, amount: number): Promise<Goal> {
  return contributeToGoal(id, amount);
}
