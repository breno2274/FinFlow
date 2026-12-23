// Envio de formularios: evita clique duplo, espera a gravacao e mostra o motivo quando ela falha

import { useId, useRef, useState } from 'react';
import { describeError } from '../services/errors';

interface FieldProps {
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

export interface Submit {
  isSaving: boolean;
  errorMsg: string;
  errorId: string;
  // Mostra o que falta corrigir e leva a pessoa ate o campo
  fail: (message: string, fieldId?: string) => void;
  clearError: () => void;
  // Atributos que ligam um campo a dica dele e ao erro, para leitores de tela
  describe: (fieldId: string, hintId?: string) => FieldProps;
  // Executa a acao e, se der certo, a conclusao. Devolve falso quando algo falhou
  submit: (action: () => Promise<unknown>, onDone?: () => void) => Promise<boolean>;
}

export function useSubmit(): Submit {
  const errorId = useId();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<{ message: string; fieldId?: string }>({ message: '' });
  const isBusy = useRef(false);

  const fail: Submit['fail'] = (message, fieldId) => {
    setError({ message, fieldId });
    if (fieldId) document.getElementById(fieldId)?.focus();
  };

  const clearError = () => setError({ message: '' });

  const describe: Submit['describe'] = (fieldId, hintId) => {
    const isInvalid = Boolean(error.message) && error.fieldId === fieldId;
    return {
      'aria-invalid': isInvalid || undefined,
      'aria-describedby': [hintId, isInvalid && errorId].filter(Boolean).join(' ') || undefined
    };
  };

  const submit: Submit['submit'] = async (action, onDone) => {
    if (isBusy.current) return false;
    isBusy.current = true;
    setIsSaving(true);
    clearError();
    try {
      await action();
      onDone?.();
      return true;
    } catch (failure) {
      setError({ message: describeError(failure) });
      return false;
    } finally {
      isBusy.current = false;
      setIsSaving(false);
    }
  };

  return { isSaving, errorMsg: error.message, errorId, fail, clearError, describe, submit };
}
