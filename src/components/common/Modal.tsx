// Componente modal acessivel para formularios e confirmacoes de tela

import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { useDialogFocus } from '../../hooks/useDialogFocus';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  // Janela sem formulario: o texto inteiro e lido ao abrir, e nao so o titulo
  isMessage?: boolean;
}

// Abre no primeiro campo do formulario ou, sem formulario, no primeiro botao do rodape
const INITIAL_FOCUS = '.modal-body input:not([type="radio"]), .modal-body select, .modal-foot button';

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, footer, isMessage }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();
  useDialogFocus(boxRef, isOpen, onClose, INITIAL_FOCUS);

  if (!isOpen) return null;

  // Fecha apenas quando o clique comeca no fundo: selecionar texto e soltar o mouse fora nao perde o formulario.
  // Enquanto a janela ainda se abre o clique e ignorado, para um clique duplo no botao nao abrir e fechar
  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (!boxRef.current?.getAnimations().length) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={isMessage ? bodyId : undefined}
        ref={boxRef}
      >
        <div className="modal-head">
          <h2 id={titleId} className="modal-title">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Fechar janela" onClick={onClose}>
            <Icon name="excluir" size={16} />
          </button>
        </div>
        <div id={bodyId} className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};
