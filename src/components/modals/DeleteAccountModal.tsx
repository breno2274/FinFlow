// Exclusao definitiva da conta, confirmada com a senha

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { PasswordField } from '../forms/PasswordField';
import { useSubmit } from '../../hooks/useSubmit';
import { deleteAccount } from '../../services/session';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({ isOpen, onClose }) => {
  const [password, setPassword] = useState('');
  const { isSaving, errorMsg, setErrorMsg, submit } = useSubmit();

  const handleClose = () => {
    setPassword('');
    setErrorMsg('');
    onClose();
  };

  // Ao dar certo a sessao termina e a tela de entrada confirma a exclusao
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(() => deleteAccount(password));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Excluir conta"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>Cancelar</button>
          <button type="submit" form="delete-account-form" className="btn btn-danger" disabled={isSaving}>
            {isSaving ? 'Excluindo…' : 'Excluir conta e dados'}
          </button>
        </>
      }
    >
      <form id="delete-account-form" onSubmit={handleSubmit} noValidate>
        <p>
          Sua conta, transações, orçamentos, metas e categorias serão apagados agora. Não há como desfazer.
          Se quiser guardar uma cópia, exporte o backup antes.
        </p>
        <PasswordField label="Sua senha" value={password} onChange={setPassword} autoComplete="current-password" />
        {errorMsg && <div className="form-error" role="alert">{errorMsg}</div>}
      </form>
    </Modal>
  );
};
