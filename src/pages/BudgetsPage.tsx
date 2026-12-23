// Limites de gasto por categoria no mes e metas de economia

import React, { useState } from 'react';
import { getBudgetsWithUsage, deleteBudget } from '../services/budgetService';
import { listGoals, deleteGoal } from '../services/goalService';
import { Budget, Goal, BudgetUsage } from '../types';
import { formatCurrency } from '../utils/format';
import { getCurrentMonthKey, getLastNMonths, formatDate } from '../utils/dates';
import { displayColor } from '../utils/colors';
import { RowActions } from '../components/common/RowActions';
import { Scale } from '../components/common/Scale';
import { EmptyState } from '../components/common/EmptyState';
import { PageHead } from '../components/layout/PageHead';
import { GoalRing } from '../components/charts/GoalRing';
import { BudgetModal } from '../components/modals/BudgetModal';
import { GoalModal } from '../components/modals/GoalModal';
import { ContributionModal } from '../components/modals/ContributionModal';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { useFinflowData } from '../hooks/useFinflowData';

// Traduz a situacao do orcamento em etiqueta
function describeStatus(b: BudgetUsage): { text: string; badge: string } {
  if (b.status === 'exceeded') return { text: `Passou do limite (${b.percentage}%)`, badge: 'badge-exceeded' };
  if (b.status === 'warning') return { text: `${b.percentage >= 100 ? 'No limite' : 'Perto do limite'} (${b.percentage}%)`, badge: 'badge-warning' };
  return { text: `${b.percentage}% usado`, badge: '' };
}

// Exibe a tela dividida entre limites orcamentarios do mes e acompanhamento de objetivos
export const BudgetsPage: React.FC = () => {
  useFinflowData();

  const [activeMonthKey, setActiveMonthKey] = useState<string>(getCurrentMonthKey());

  // Estados dos modais de interacao
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [budgetToEdit, setBudgetToEdit] = useState<Budget | null>(null);
  const [budgetToDelete, setBudgetToDelete] = useState<Budget | null>(null);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<Goal | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);

  const [contribGoal, setContribGoal] = useState<Goal | null>(null);

  const monthOptions = getLastNMonths(6);
  const budgetsUsage = getBudgetsWithUsage(activeMonthKey);
  const goals = listGoals();

  const openNewBudget = () => {
    setBudgetToEdit(null);
    setIsBudgetModalOpen(true);
  };

  const openNewGoal = () => {
    setGoalToEdit(null);
    setIsGoalModalOpen(true);
  };

  const handleDeleteBudget = async () => {
    if (budgetToDelete) await deleteBudget(budgetToDelete.id);
  };

  const handleDeleteGoal = async () => {
    if (goalToDelete) await deleteGoal(goalToDelete.id);
  };

  return (
    <div>
      <PageHead lines={['Orçamentos', 'e metas']} lead="Limites para gastar menos, metas para guardar mais.">
        <button type="button" className="btn btn-secondary" onClick={openNewBudget}>Criar orçamento</button>
        <button type="button" className="btn btn-primary" onClick={openNewGoal}>Nova meta</button>
      </PageHead>

      <section className="page-section" aria-labelledby="heading-orcamentos">
        <div className="panel-head">
          <h2 id="heading-orcamentos" className="panel-title">Orçamentos por categoria</h2>
          <select
            className="input is-inline"
            aria-label="Mês do orçamento"
            value={activeMonthKey}
            onChange={(e) => setActiveMonthKey(e.target.value)}
          >
            {monthOptions.map((m: { key: string; label: string }) => (
              <option key={m.key} value={m.key}>{m.label}</option>
            ))}
          </select>
        </div>

        {budgetsUsage.length === 0 ? (
          <EmptyState
            title="Nenhum orçamento neste mês"
            description="Escolha uma categoria e o máximo que quer gastar nela. O Finflow mostra quando você chegar perto."
            actionText="Criar orçamento"
            onAction={openNewBudget}
          />
        ) : (
          <ul className="budget-list">
            {budgetsUsage.map((b: BudgetUsage) => {
              const name = b.category?.name || 'Outras';
              const status = describeStatus(b);
              return (
                <li key={b.budget.id}>
                  <div className="budget-name">
                    <span className="category-name">
                      <span className="category-dot" style={{ backgroundColor: displayColor(b.category?.color) }} />
                      <strong className="panel-title">{name}</strong>
                    </span>
                    <span className={`badge ${status.badge}`}>{status.text}</span>
                  </div>

                  <div className="budget-measure">
                    <Scale
                      percentage={b.percentage}
                      label={`Orçamento de ${name}`}
                      hasMark={b.status !== 'normal'}
                      isExceeded={b.status === 'exceeded'}
                    />
                    <p className="budget-amounts">
                      <span>Gasto: <strong className="money">{formatCurrency(b.spent)}</strong> de <span className="money">{formatCurrency(b.budget.limitAmount)}</span></span>
                      {b.status === 'exceeded'
                        ? <span className="is-out">Passou <span className="money">{formatCurrency(b.spent - b.budget.limitAmount)}</span></span>
                        : <span>Restam <span className="money">{formatCurrency(b.remaining)}</span></span>}
                    </p>
                  </div>

                  <RowActions
                    itemName={`orçamento de ${name}`}
                    onEdit={() => {
                      setBudgetToEdit(b.budget);
                      setIsBudgetModalOpen(true);
                    }}
                    onDelete={() => setBudgetToDelete(b.budget)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="heading-metas">
        <div className="panel-head">
          <h2 id="heading-metas" className="panel-title">Metas</h2>
          <span className="panel-note">Quanto já guardou para cada uma</span>
        </div>

        {goals.length === 0 ? (
          <EmptyState
            title="Nenhuma meta ainda"
            description="Uma viagem, uma reserva, um curso: diga quanto custa e veja quanto falta."
            actionText="Nova meta"
            onAction={openNewGoal}
          />
        ) : (
          <ul className="goal-list">
            {goals.map((goal: Goal) => {
              const pct = goal.targetAmount > 0
                ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
                : 0;

              return (
                <li key={goal.id} className={`goal ${pct >= 100 ? 'inverted' : ''}`}>
                  <div className="goal-top">
                    <GoalRing percentage={pct} color={pct >= 100 ? 'var(--accent)' : displayColor(goal.color)} />
                    <RowActions
                      itemName={`meta ${goal.name}`}
                      onEdit={() => {
                        setGoalToEdit(goal);
                        setIsGoalModalOpen(true);
                      }}
                      onDelete={() => setGoalToDelete(goal)}
                    />
                  </div>
                  <h3 className="goal-name">{goal.name}</h3>
                  <p>
                    <strong className="money">{formatCurrency(goal.currentAmount)}</strong> de{' '}
                    <span className="money">{formatCurrency(goal.targetAmount)}</span>
                  </p>
                  {goal.targetDate && <p className="panel-note">Até {formatDate(goal.targetDate, 'full')}</p>}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    aria-label={`Adicionar valor em ${goal.name}`}
                    onClick={() => setContribGoal(goal)}
                  >
                    Adicionar valor
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => {
          setIsBudgetModalOpen(false);
          setBudgetToEdit(null);
        }}
        activeMonthKey={activeMonthKey}
        budgetToEdit={budgetToEdit}
      />

      <GoalModal
        isOpen={isGoalModalOpen}
        onClose={() => {
          setIsGoalModalOpen(false);
          setGoalToEdit(null);
        }}
        goalToEdit={goalToEdit}
      />

      <ContributionModal
        isOpen={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        goal={contribGoal}
      />

      <ConfirmModal
        isOpen={Boolean(budgetToDelete)}
        onClose={() => setBudgetToDelete(null)}
        onConfirm={handleDeleteBudget}
        title="Excluir orçamento?"
        message="Só o limite será apagado. Suas transações continuam onde estão."
      />

      <ConfirmModal
        isOpen={Boolean(goalToDelete)}
        onClose={() => setGoalToDelete(null)}
        onConfirm={handleDeleteGoal}
        title="Excluir meta?"
        message={`A meta “${goalToDelete?.name}” e o valor anotado nela serão apagados para sempre.`}
      />
    </div>
  );
};

