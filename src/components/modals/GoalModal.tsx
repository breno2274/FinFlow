// Modal para definicao de novas metas de economia ou edicao de objetivos em andamento

import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { ColorPicker } from '../forms/ColorPicker';
import { PALETTE } from '../../utils/colors';
import { Goal } from '../../types';
import { createGoal, updateGoal } from '../../services/goalService';
import { getTodayISO } from '../../utils/dates';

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
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (goalToEdit) {
      setName(goalToEdit.name);
      setTargetAmount(String(goalToEdit.targetAmount));
      setCurrentAmount(String(goalToEdit.currentAmount));
      setTargetDate(goalToEdit.targetDate);
      setColor(goalToEdit.color || PALETTE[0].value);
      setErrorMsg('');
    } else {
      setName('');
      setTargetAmount('');
      setCurrentAmount('0');
      setTargetDate(getTodayISO());
      setColor(PALETTE[0].value);
      setErrorMsg('');
    }
  }, [goalToEdit, isOpen]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    if (!name.trim()) {
      setErrorMsg('Informe o nome da meta de economia.');
      return;
    }

    const numTarget = parseFloat(targetAmount.replace(',', '.'));
    if (isNaN(numTarget) || numTarget <= 0) {
      setErrorMsg('Informe um valor pretendido válido e maior que zero.');
      return;
    }

    const numCurrent = parseFloat(currentAmount.replace(',', '.')) || 0;

    if (goalToEdit) {
      updateGoal(goalToEdit.id, {
        name: name.trim(),
        targetAmount: numTarget,
        currentAmount: numCurrent,
        targetDate: targetDate || getTodayISO(),
        color
      });
    } else {
      createGoal({
        name: name.trim(),
        targetAmount: numTarget,
        currentAmount: numCurrent,
        targetDate: targetDate || getTodayISO(),
        color
      });
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={goalToEdit ? 'Editar meta' : 'Nova meta de economia'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="goal-form" className="btn btn-primary" onClick={handleSubmit}>
            Salvar meta
          </button>
        </>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="goal-name" className="field-label">
            Nome do objetivo <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            id="goal-name"
            className="input"
            placeholder="Ex.: Viagem de férias, Reserva de emergência"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="goal-target" className="field-label">
              Valor pretendido (R$) <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              id="goal-target"
              className="input"
              placeholder="Ex.: 5000,00"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="goal-current" className="field-label">
              Valor inicial guardado (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              id="goal-current"
              className="input"
              placeholder="0,00"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="goal-date" className="field-label">
            Data limite desejada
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

        {errorMsg && (
          <div className="form-error" role="alert">
            {errorMsg}
          </div>
        )}
      </form>
    </Modal>
  );
};

