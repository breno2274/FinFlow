// Codigo de recuperacao novo para quem ja tem conta. O anterior deixa de valer

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { FormError } from '../forms/FormError';
import { PasswordField } from '../forms/PasswordField';
import { RecoveryCode } from '../forms/RecoveryCode';
import { useSubmit } from '../../hooks/useSubmit';
import { createRecoveryCode } from '../../services/session';

interface RecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  hasCode: boolean;
}

export const RecoveryModal: React.FC<RecoveryModalProps> = ({ isOpen, onClose, hasCode }) => {
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const form = useSubmit();

  // Nem a senha nem o codigo ficam na memoria depois que a janela fecha
  const handleClose = () => {
    setPassword('');
    setCode('');
    form.clearError();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return form.fail('Digite a sua senha.', 'recovery-password');
    form.submit(async () => setCode(await createRecoveryCode(password)));
  };

  return (
    <>
      <Modal
        isOpen={isOpen && !code}
        onClose={handleClose}
        title="Criar código de recuperação"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={handleClose}>Cancelar</button>
            <button type="submit" form="recovery-form" className="btn btn-primary" disabled={form.isSaving}>
              {form.isSaving ? 'Criando…' : 'Criar código'}
            </button>
          </>
        }
      >
        <form id="recovery-form" onSubmit={handleSubmit} noValidate>
          <p className="modal-text">
            {hasCode
              ? 'O código novo toma o lugar do anterior, que deixa de valer.'
              : 'Com ele você cria uma senha nova se esquecer a atual.'}
          </p>
          <PasswordField
            id="recovery-password"
            label="Sua senha"
            value={password}
            onChange={setPassword}
            form={form}
            autoComplete="current-password"
          />
          <FormError form={form} />
        </form>
      </Modal>

      <Modal
        isOpen={isOpen && Boolean(code)}
        onClose={handleClose}
        title="Guarde este código"
        isMessage
        footer={<button type="button" className="btn btn-primary" onClick={handleClose}>Já guardei</button>}
      >
        <p className="modal-text">Se você esquecer a senha, é com ele que você volta para a sua conta. Ele não aparece de novo.</p>
        <RecoveryCode code={code} />
      </Modal>
    </>
  );
};
