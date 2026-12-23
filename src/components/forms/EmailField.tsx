// Campo de e-mail das telas de entrada, cadastro e recuperacao

import React from 'react';
import { Submit } from '../../hooks/useSubmit';

interface EmailFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  form: Submit;
}

export const EmailField: React.FC<EmailFieldProps> = ({ id, value, onChange, form }) => (
  <div className="field">
    <label htmlFor={id} className="field-label">E-mail</label>
    <input
      type="email"
      id={id}
      className="input"
      placeholder="voce@email.com"
      autoComplete="username"
      maxLength={254}
      {...form.describe(id)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
    />
  </div>
);
