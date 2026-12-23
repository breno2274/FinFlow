// Motivo de um formulario nao ter sido enviado, lido na hora por leitores de tela

import React from 'react';
import { Submit } from '../../hooks/useSubmit';

export const FormError: React.FC<{ form: Submit }> = ({ form }) =>
  form.errorMsg ? <div id={form.errorId} className="form-error" role="alert">{form.errorMsg}</div> : null;
