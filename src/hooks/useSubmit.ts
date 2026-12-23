// Envio de formularios: evita clique duplo, espera a gravacao e mostra o motivo quando ela falha

import { useRef, useState } from 'react';
import { describeError } from '../services/errors';

export interface Submit {
  isSaving: boolean;
  errorMsg: string;
  setErrorMsg: (message: string) => void;
  // Executa a acao e, se der certo, a conclusao. Devolve falso quando algo falhou
  submit: (action: () => Promise<unknown>, onDone?: () => void) => Promise<boolean>;
}

export function useSubmit(): Submit {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const isBusy = useRef(false);

  const submit: Submit['submit'] = async (action, onDone) => {
    if (isBusy.current) return false;
    isBusy.current = true;
    setIsSaving(true);
    setErrorMsg('');
    try {
      await action();
      onDone?.();
      return true;
    } catch (error) {
      setErrorMsg(describeError(error));
      return false;
    } finally {
      isBusy.current = false;
      setIsSaving(false);
    }
  };

  return { isSaving, errorMsg, setErrorMsg, submit };
}
