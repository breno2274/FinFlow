// Dialogo de confirmacao para acoes irreversiveis como exclusao de registros

import React from 'react';
import { Modal } from '../common/Modal';
import { FormError } from '../forms/FormError';
import { useSubmit } from '../../hooks/useSubmit';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<unknown>;
  title: string;
  message: string;
  confirmText?: string;
  isDanger?: boolean;
}

// Exibe aviso claro solicitando autorizacao do usuario antes de remover dados
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Excluir',
  isDanger = true
}) => {
  const form = useSubmit();

  const handleClose = () => {
    form.clearError();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      isMessage
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Cancelar
          </button>
          <button
            type="button"
            className={isDanger ? 'btn btn-danger' : 'btn btn-primary'}
            disabled={form.isSaving}
            onClick={() => form.submit(onConfirm, onClose)}
          >
            {form.isSaving ? 'Aguarde…' : confirmText}
          </button>
        </>
      }
    >
      <p>{message}</p>
      <FormError form={form} />
    </Modal>
  );
};

