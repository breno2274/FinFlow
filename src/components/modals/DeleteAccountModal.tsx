// Exclusao definitiva da conta, confirmada com a senha

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { PasswordField } from '../forms/PasswordField';
import { FormError } from '../forms/FormError';
import { useSubmit } from '../../hooks/useSubmit';
import { deleteAccount } from '../../services/session';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({ isOpen, onClose }) => {
  const [password, setPassword] = useState('');
  const form = useSubmit();

  const handleClose = () => {
    setPassword('');
    form.clearError();
    onClose();
  };

  // Ao dar certo a sessao termina e a tela de entrada confirma a exclusao
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return form.fail('Digite a sua senha.', 'delete-password');
    form.submit(() => deleteAccount(password));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Excluir conta"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>Cancelar</button>
          <button type="submit" form="delete-account-form" className="btn btn-danger" disabled={form.isSaving}>
            {form.isSaving ? 'Excluindo…' : 'Excluir conta e dados'}
          </button>
        </>
      }
    >
      <form id="delete-account-form" onSubmit={handleSubmit} noValidate>
        <p className="modal-text">
          Sua conta e tudo o que está nela serão apagados agora, para sempre.
          Se quiser guardar suas transações, baixe a planilha antes.
        </p>
        <PasswordField
          id="delete-password"
          label="Sua senha"
          value={password}
          onChange={setPassword}
          form={form}
          autoComplete="current-password"
        />
        <FormError form={form} />
      </form>
    </Modal>
  );
};
