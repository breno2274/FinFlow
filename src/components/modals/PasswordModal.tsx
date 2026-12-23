// Troca de senha. O servidor encerra o acesso dos outros aparelhos

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { MIN_PASSWORD, PASSWORD_HINT, PasswordField } from '../forms/PasswordField';
import { FormError } from '../forms/FormError';
import { useSubmit } from '../../hooks/useSubmit';
import { changePassword } from '../../services/session';

interface PasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChanged: () => void;
}

export const PasswordModal: React.FC<PasswordModalProps> = ({ isOpen, onClose, onChanged }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const form = useSubmit();

  // As senhas nao ficam na memoria depois que a janela fecha
  const handleClose = () => {
    setCurrent('');
    setNext('');
    form.clearError();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return form.fail('Digite a senha atual.', 'password-current');
    if (next.length < MIN_PASSWORD) {
      return form.fail(`A senha nova precisa ter pelo menos ${MIN_PASSWORD} caracteres.`, 'password-next');
    }
    form.submit(() => changePassword(current, next), () => {
      handleClose();
      onChanged();
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Trocar senha"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>Cancelar</button>
          <button type="submit" form="password-form" className="btn btn-primary" disabled={form.isSaving}>
            {form.isSaving ? 'Salvando…' : 'Trocar senha'}
          </button>
        </>
      }
    >
      <form id="password-form" onSubmit={handleSubmit} noValidate>
        <PasswordField
          id="password-current"
          label="Senha atual"
          value={current}
          onChange={setCurrent}
          form={form}
          autoComplete="current-password"
        />
        <PasswordField
          id="password-next"
          label="Senha nova"
          value={next}
          onChange={setNext}
          form={form}
          autoComplete="new-password"
          hint={PASSWORD_HINT}
        />
        <FormError form={form} />
      </form>
    </Modal>
  );
};
