// Modal de formulario para cadastro e edicao de receitas ou despesas com validacao de campos

import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { TypeSwitch } from '../forms/TypeSwitch';
import { Transaction, TransactionType } from '../../types';
import { listCategories } from '../../services/categoryService';
import { createTransaction, updateTransaction } from '../../services/transactionService';
import { getTodayISO } from '../../utils/dates';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactionToEdit?: Transaction | null;
  defaultType?: TransactionType;
}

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
  const [errorMsg, setErrorMsg] = useState('');

  // Categorias disponiveis filtradas conforme o tipo de movimentacao selecionado
  const availableCategories = listCategories(type);

  // Preenche os campos caso esteja em modo de edicao ou reseta para um novo registro
  useEffect(() => {
    if (transactionToEdit) {
      setType(transactionToEdit.type);
      setDescription(transactionToEdit.description);
      setAmount(String(transactionToEdit.amount));
      setDate(transactionToEdit.date);
      setCategoryId(transactionToEdit.categoryId);
      setNotes(transactionToEdit.notes || '');
      setErrorMsg('');
    } else {
      setType(defaultType);
      setDescription('');
      setAmount('');
      setDate(getTodayISO());
      setNotes('');
      setErrorMsg('');
      const defaultCats = listCategories(defaultType);
      if (defaultCats.length > 0) {
        setCategoryId(defaultCats[0].id);
      }
    }
  }, [transactionToEdit, defaultType, isOpen]);

  // Atualiza a categoria padrao sempre que o usuario alternar entre receita e despesa
  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    const cats = listCategories(newType);
    if (cats.length > 0) {
      setCategoryId(cats[0].id);
    } else {
      setCategoryId('');
    }
  };

  // Valida a digitacao da descricao limitando a no maximo 5 digitos numericos
  const handleDescriptionChange = (val: string) => {
    const digitCount = (val.match(/\d/g) || []).length;
    if (digitCount > 5) {
      setErrorMsg('A descrição pode conter no máximo 5 dígitos numéricos.');
      return;
    }
    setErrorMsg('');
    setDescription(val);
  };

  // Valida e grava a transacao no armazenamento local
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    if (!description.trim()) {
      setErrorMsg('Informe a descrição da movimentação.');
      return;
    }

    const digitCount = (description.match(/\d/g) || []).length;
    if (digitCount > 5) {
      setErrorMsg('A descrição pode conter no máximo 5 dígitos numéricos.');
      return;
    }

    const numAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMsg('Informe um valor monetário positivo maior que zero.');
      return;
    }

    if (!categoryId) {
      setErrorMsg('Selecione uma categoria para a transação.');
      return;
    }

    if (transactionToEdit) {
      updateTransaction(transactionToEdit.id, {
        description: description.trim(),
        amount: numAmount,
        type,
        categoryId,
        date,
        notes: notes.trim()
      });
    } else {
      createTransaction({
        description: description.trim(),
        amount: numAmount,
        type,
        categoryId,
        date,
        notes: notes.trim()
      });
    }

    onClose();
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
          <button type="submit" form="transaction-form" className="btn btn-primary" onClick={handleSubmit}>
            {transactionToEdit ? 'Salvar alterações' : 'Salvar transação'}
          </button>
        </>
      }
    >
      <form id="transaction-form" onSubmit={handleSubmit} noValidate>
        <TypeSwitch legend="Tipo de movimentação" value={type} onChange={handleTypeChange} />

        <div className="field">
          <label htmlFor="tx-description" className="field-label">
            Descrição <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            id="tx-description"
            className="input"
            placeholder="Ex.: Supermercado, Salário, Internet"
            value={description}
            onChange={(e) => handleDescriptionChange(e.target.value)}
            required
          />
          <span className="field-hint">
            Apenas texto ou com no máximo 5 dígitos numéricos.
          </span>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="tx-amount" className="field-label">
              Valor (R$) <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              id="tx-amount"
              className="input"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="tx-date" className="field-label">
              Data <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              type="date"
              id="tx-date"
              className="input"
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
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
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
            placeholder="Anotações contextuais sobre esta movimentação..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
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

