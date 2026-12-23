// Janela para somar um valor ao que ja foi guardado em uma meta

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { AmountField } from '../forms/AmountField';
import { FormError } from '../forms/FormError';
import { useSubmit } from '../../hooks/useSubmit';
import { Goal } from '../../types';
import { addGoalContribution } from '../../services/goalService';
import { formatCurrency, parseAmount } from '../../utils/format';

interface ContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal | null;
}

export const ContributionModal: React.FC<ContributionModalProps> = ({
  isOpen,
  onClose,
  goal
}) => {
  const [amount, setAmount] = useState('');
  const form = useSubmit();

  if (!goal) return null;

  const handleClose = () => {
    setAmount('');
    form.clearError();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!value) return form.fail('Digite quanto você guardou. Ex.: 250,00.', 'contrib-amount');
    form.submit(() => addGoalContribution(goal.id, value), handleClose);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`Adicionar valor: ${goal.name}`}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Cancelar
          </button>
          <button type="submit" form="contrib-form" className="btn btn-primary" disabled={form.isSaving}>
            {form.isSaving ? 'Salvando…' : 'Adicionar valor'}
          </button>
        </>
      }
    >
      <form id="contrib-form" onSubmit={handleSubmit} noValidate>
        <p className="modal-text">
          Você já guardou <strong>{formatCurrency(goal.currentAmount)}</strong> de {formatCurrency(goal.targetAmount)}.
        </p>

        <AmountField
          id="contrib-amount"
          label="Quanto você guardou agora (R$)"
          value={amount}
          onChange={setAmount}
          form={form}
          placeholder="Ex.: 250,00"
        />

        <FormError form={form} />
      </form>
    </Modal>
  );
};

