// Troca de senha. As sessoes abertas em outros aparelhos sao encerradas pelo servidor

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { MIN_PASSWORD, PASSWORD_HINT, PasswordField } from '../forms/PasswordField';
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
  const { isSaving, errorMsg, setErrorMsg, submit } = useSubmit();

  // As senhas nao ficam na memoria depois que a janela fecha
  const handleClose = () => {
    setCurrent('');
    setNext('');
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < MIN_PASSWORD) {
      setErrorMsg(`A senha nova precisa ter pelo menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    submit(() => changePassword(current, next), () => {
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
          <button type="submit" form="password-form" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Salvando…' : 'Trocar senha'}
          </button>
        </>
      }
    >
      <form id="password-form" onSubmit={handleSubmit} noValidate>
        <PasswordField label="Senha atual" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="Senha nova" value={next} onChange={setNext} autoComplete="new-password" hint={PASSWORD_HINT} />
        {errorMsg && <div className="form-error" role="alert">{errorMsg}</div>}
      </form>
    </Modal>
  );
};
