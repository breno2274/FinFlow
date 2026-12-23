// Modal para definicao de novas metas de economia ou edicao de objetivos em andamento

import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { AmountField } from '../forms/AmountField';
import { FormError } from '../forms/FormError';
import { useSubmit } from '../../hooks/useSubmit';
import { ColorPicker } from '../forms/ColorPicker';
import { PALETTE } from '../../utils/colors';
import { Goal } from '../../types';
import { createGoal, updateGoal } from '../../services/goalService';
import { parseAmount, toAmountInput } from '../../utils/format';

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  goalToEdit?: Goal | null;
}

// Permite estipular prazos, metas em dinheiro e cores de identificacao
export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen,
  onClose,
  goalToEdit
}) => {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState(PALETTE[0].value);
  const form = useSubmit();

  useEffect(() => {
    form.clearError();
    if (goalToEdit) {
      setName(goalToEdit.name);
      setTargetAmount(toAmountInput(goalToEdit.targetAmount));
      setCurrentAmount(toAmountInput(goalToEdit.currentAmount));
      setTargetDate(goalToEdit.targetDate);
      setColor(goalToEdit.color || PALETTE[0].value);
    } else {
      setName('');
      setTargetAmount('');
      setCurrentAmount('');
      setTargetDate('');
      setColor(PALETTE[0].value);
    }
  }, [goalToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return form.fail('Digite o nome da meta.', 'goal-name');

    const target = parseAmount(targetAmount);
    if (!target) return form.fail('Digite quanto quer juntar. Ex.: 5.000,00.', 'goal-target');

    // Em branco quer dizer que ainda nao ha nada guardado
    const current = currentAmount.trim() ? parseAmount(currentAmount) : 0;
    if (current === null) return form.fail('Digite quanto já guardou. Ex.: 200,00.', 'goal-current');

    const values = {
      name: name.trim(),
      targetAmount: target,
      currentAmount: current,
      targetDate,
      color
    };
    form.submit(() => (goalToEdit ? updateGoal(goalToEdit.id, values) : createGoal(values)), onClose);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={goalToEdit ? 'Editar meta' : 'Nova meta'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="goal-form" className="btn btn-primary" disabled={form.isSaving}>
            {form.isSaving ? 'Salvando…' : 'Salvar meta'}
          </button>
        </>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="goal-name" className="field-label">
            O que você quer conquistar <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            id="goal-name"
            className="input"
            placeholder="Ex.: Viagem de férias, Reserva de emergência"
            maxLength={80}
            {...form.describe('goal-name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="field-row">
          <AmountField
            id="goal-target"
            label="Quanto quer juntar (R$)"
            value={targetAmount}
            onChange={setTargetAmount}
            form={form}
            placeholder="Ex.: 5.000,00"
          />

          <AmountField
            id="goal-current"
            label="Quanto já guardou (R$)"
            value={currentAmount}
            onChange={setCurrentAmount}
            form={form}
            isRequired={false}
          />
        </div>

        <div className="field">
          <label htmlFor="goal-date" className="field-label">
            Até quando (opcional)
          </label>
          <input
            type="date"
            id="goal-date"
            className="input"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>

        <ColorPicker legend="Cor" value={color} onChange={setColor} />

        <FormError form={form} />
      </form>
    </Modal>
  );
};

