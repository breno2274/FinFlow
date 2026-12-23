// Modal para criacao e edicao de categorias com selecao de paleta de cores

import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { useSubmit } from '../../hooks/useSubmit';
import { TypeSwitch } from '../forms/TypeSwitch';
import { ColorPicker } from '../forms/ColorPicker';
import { PALETTE } from '../../utils/colors';
import { Category, TransactionType } from '../../types';
import { createCategory, updateCategory } from '../../services/categoryService';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryToEdit?: Category | null;
  defaultType?: TransactionType;
}

// Permite cadastrar categorias personalizadas escolhendo o tipo e o tom de cor de destaque
export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  categoryToEdit,
  defaultType = 'despesa'
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>(defaultType);
  const [color, setColor] = useState(PALETTE[0].value);
  const { isSaving, errorMsg, setErrorMsg, submit } = useSubmit();

  useEffect(() => {
    if (categoryToEdit) {
      setName(categoryToEdit.name);
      setType(categoryToEdit.type);
      setColor(categoryToEdit.color || PALETTE[0].value);
      setErrorMsg('');
    } else {
      setName('');
      setType(defaultType);
      setColor(PALETTE[0].value);
      setErrorMsg('');
    }
  }, [categoryToEdit, defaultType, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Informe o nome da categoria.');
      return;
    }

    const values = { name: name.trim(), type, color };
    submit(() => (categoryToEdit ? updateCategory(categoryToEdit.id, values) : createCategory(values)), onClose);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={categoryToEdit ? 'Editar categoria' : 'Nova categoria'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="category-form" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Salvando…' : 'Salvar categoria'}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="cat-name" className="field-label">
            Nome da categoria <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            id="cat-name"
            className="input"
            placeholder="Ex.: Educação, Assinaturas, Freelance"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <TypeSwitch legend="Tipo da categoria" value={type} onChange={setType} />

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

