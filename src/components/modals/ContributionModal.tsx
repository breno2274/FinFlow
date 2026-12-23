// Modal para registrar novos aportes de economia em uma meta ativa

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useSubmit } from '../../hooks/useSubmit';
import { Goal } from '../../types';
import { addGoalContribution } from '../../services/goalService';
import { formatCurrency } from '../../utils/format';

interface ContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal | null;
}

// Permite ao usuario somar um novo valor ao total ja acumulado do objetivo
export const ContributionModal: React.FC<ContributionModalProps> = ({
  isOpen,
  onClose,
  goal
}) => {
  const [amount, setAmount] = useState('');
  const { isSaving, errorMsg, setErrorMsg, submit } = useSubmit();

  if (!goal) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMsg('Informe um valor de aporte maior que zero.');
      return;
    }

    submit(() => addGoalContribution(goal.id, numAmount), () => {
      setAmount('');
      onClose();
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Adicionar aporte: ${goal.name}`}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="contrib-form" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Salvando…' : 'Confirmar aporte'}
          </button>
        </>
      }
    >
      <form id="contrib-form" onSubmit={handleSubmit} noValidate>
        <p style={{ marginBottom: 'var(--s5)' }}>
          Progresso atual: <strong>{formatCurrency(goal.currentAmount)}</strong> de {formatCurrency(goal.targetAmount)}
        </p>

        <div className="field">
          <label htmlFor="contrib-amount" className="field-label">
            Valor do aporte (R$) <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            id="contrib-amount"
            className="input"
            placeholder="Ex.: 250,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
            required
          />
        </div>

        {errorMsg && (
          <div className="form-error" role="alert">
            {errorMsg}
          </div>
        )}
      </form>
    </Modal>
  );
};

