// Modal de formulario para cadastro e edicao de receitas ou despesas com validacao de campos

import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { AmountField } from '../forms/AmountField';
import { FormError } from '../forms/FormError';
import { useSubmit } from '../../hooks/useSubmit';
import { TypeSwitch } from '../forms/TypeSwitch';
import { Transaction, TransactionType } from '../../types';
import { listCategories } from '../../services/categoryService';
import { createTransaction, updateTransaction } from '../../services/transactionService';
import { getTodayISO } from '../../utils/dates';
import { parseAmount, toAmountInput } from '../../utils/format';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactionToEdit?: Transaction | null;
  defaultType?: TransactionType;
}

// Uma descricao cheia de numeros costuma ser um cartao ou documento, que nao deve ficar guardado aqui
const MAX_DIGITS = 5;
const countDigits = (text: string): number => (text.match(/\d/g) || []).length;

// Controla o estado interno do formulario de lancamentos validando valores obrigatorios
export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  transactionToEdit,
  defaultType = 'despesa'
}) => {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [categoryId, setCategoryId] = useState('');
  const [notes, setNotes] = useState('');
  const form = useSubmit();

  // Categorias disponiveis filtradas conforme o tipo de movimentacao selecionado
  const availableCategories = listCategories(type);

  // Preenche os campos caso esteja em modo de edicao ou reseta para um novo registro
  useEffect(() => {
    form.clearError();
    if (transactionToEdit) {
      setType(transactionToEdit.type);
      setDescription(transactionToEdit.description);
      setAmount(toAmountInput(transactionToEdit.amount));
      setDate(transactionToEdit.date);
      setCategoryId(transactionToEdit.categoryId);
      setNotes(transactionToEdit.notes || '');
    } else {
      setType(defaultType);
      setDescription('');
      setAmount('');
      setDate(getTodayISO());
      setNotes('');
      setCategoryId('');
    }
  }, [transactionToEdit, defaultType, isOpen]);

  // As categorias de despesa nao servem para receita, entao a escolha recomeca
  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setCategoryId('');
  };

  // Valida e grava a transacao
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return form.fail('Digite o que foi. Ex.: Supermercado.', 'tx-description');
    if (countDigits(description) > MAX_DIGITS) {
      return form.fail(`Use no máximo ${MAX_DIGITS} números na descrição.`, 'tx-description');
    }
    const value = parseAmount(amount);
    if (!value) return form.fail('Digite o valor em reais. Ex.: 45,90.', 'tx-amount');
    if (!date) return form.fail('Escolha a data.', 'tx-date');
    if (!categoryId) return form.fail('Escolha uma categoria. Se não houver nenhuma, crie uma em Categorias.', 'tx-category');

    const values = { description: description.trim(), amount: value, type, categoryId, date, notes: notes.trim() };
    form.submit(() => (transactionToEdit ? updateTransaction(transactionToEdit.id, values) : createTransaction(values)), onClose);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={transactionToEdit ? 'Editar transação' : 'Nova transação'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="transaction-form" className="btn btn-primary" disabled={form.isSaving}>
            {form.isSaving ? 'Salvando…' : (transactionToEdit ? 'Salvar alterações' : 'Salvar transação')}
          </button>
        </>
      }
    >
      <form id="transaction-form" onSubmit={handleSubmit} noValidate>
        <TypeSwitch legend="Você gastou ou recebeu?" value={type} onChange={handleTypeChange} />

        <div className="field">
          <label htmlFor="tx-description" className="field-label">
            Descrição <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            id="tx-description"
            className="input"
            placeholder="Ex.: Supermercado, Salário, Internet"
            maxLength={120}
            {...form.describe('tx-description', 'tx-description-hint')}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
          <span id="tx-description-hint" className="field-hint">Não escreva números de cartão ou de documento.</span>
        </div>

        <div className="field-row">
          <AmountField id="tx-amount" label="Valor (R$)" value={amount} onChange={setAmount} form={form} />

          <div className="field">
            <label htmlFor="tx-date" className="field-label">
              Data <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              type="date"
              id="tx-date"
              className="input"
              {...form.describe('tx-date')}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="tx-category" className="field-label">
            Categoria <span className="required" aria-hidden="true">*</span>
          </label>
          <select
            id="tx-category"
            className="input"
            {...form.describe('tx-category')}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="" disabled>Escolha uma categoria</option>
            {availableCategories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="tx-notes" className="field-label">
            Observações (opcional)
          </label>
          <textarea
            id="tx-notes"
            className="input"
            rows={2}
            maxLength={500}
            placeholder="Algo que queira lembrar depois"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <FormError form={form} />
      </form>
    </Modal>
  );
};

