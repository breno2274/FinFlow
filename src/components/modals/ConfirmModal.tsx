// Dialogo de confirmacao para acoes irreversiveis como exclusao de registros

import React from 'react';
import { Modal } from '../common/Modal';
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
  confirmText = 'Confirmar',
  isDanger = true
}) => {
  const { isSaving, errorMsg, setErrorMsg, submit } = useSubmit();

  const handleClose = () => {
    setErrorMsg('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Cancelar
          </button>
          <button
            type="button"
            className={isDanger ? 'btn btn-danger' : 'btn btn-primary'}
            disabled={isSaving}
            onClick={() => submit(onConfirm, onClose)}
          >
            {isSaving ? 'Aguarde…' : confirmText}
          </button>
        </>
      }
    >
      <p>
        {message}
      </p>
      {errorMsg && <div className="form-error" role="alert">{errorMsg}</div>}
    </Modal>
  );
};

