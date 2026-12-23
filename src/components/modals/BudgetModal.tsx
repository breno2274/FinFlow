// Janela para criar e ajustar o limite de gasto de uma categoria no mes

import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { AmountField } from '../forms/AmountField';
import { FormError } from '../forms/FormError';
import { useSubmit } from '../../hooks/useSubmit';
import { Budget } from '../../types';
import { listCategories } from '../../services/categoryService';
import { createBudget, updateBudget } from '../../services/budgetService';
import { formatMonthYear } from '../../utils/dates';
import { parseAmount, toAmountInput } from '../../utils/format';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMonthKey: string;
  budgetToEdit?: Budget | null;
}

// Controla o cadastro de tetos de gastos para categorias de despesas
export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  activeMonthKey,
  budgetToEdit
}) => {
  const [categoryId, setCategoryId] = useState('');
  const [limitAmount, setLimitAmount] = useState('');
  const [monthKey, setMonthKey] = useState(activeMonthKey);
  const form = useSubmit();

  const expenseCategories = listCategories('despesa');

  // Preenche valores existentes caso seja uma edicao ou reseta campos
  useEffect(() => {
    form.clearError();
    if (budgetToEdit) {
      setCategoryId(budgetToEdit.categoryId);
      setLimitAmount(toAmountInput(budgetToEdit.limitAmount));
      setMonthKey(budgetToEdit.monthKey);
    } else {
      setMonthKey(activeMonthKey);
      setLimitAmount('');
      setCategoryId('');
    }
  }, [budgetToEdit, activeMonthKey, isOpen]);

  // Salva ou atualiza o teto orcamentario
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) return form.fail('Escolha uma categoria. Se não houver nenhuma, crie uma em Categorias.', 'budget-cat');
    const limit = parseAmount(limitAmount);
    if (!limit) return form.fail('Digite o limite em reais. Ex.: 900,00.', 'budget-limit');

    const values = { categoryId, limitAmount: limit, monthKey };
    form.submit(() => (budgetToEdit ? updateBudget(budgetToEdit.id, values) : createBudget(values)), onClose);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={budgetToEdit ? 'Editar orçamento' : 'Criar orçamento'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="budget-form" className="btn btn-primary" disabled={form.isSaving}>
            {form.isSaving ? 'Salvando…' : 'Salvar orçamento'}
          </button>
        </>
      }
    >
      <form id="budget-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="budget-cat" className="field-label">
            Categoria <span className="required" aria-hidden="true">*</span>
          </label>
          <select
            id="budget-cat"
            className="input"
            {...form.describe('budget-cat')}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="" disabled>Escolha uma categoria</option>
            {expenseCategories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <AmountField
          id="budget-limit"
          label="Quanto quer gastar no máximo (R$)"
          value={limitAmount}
          onChange={setLimitAmount}
          form={form}
          placeholder="Ex.: 900,00"
        />
        <p className="field-hint modal-text">Este limite vale para {formatMonthYear(monthKey).toLowerCase()}.</p>

        <FormError form={form} />
      </form>
    </Modal>
  );
};

