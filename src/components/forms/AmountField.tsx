// Campo de valor em reais. E um campo de texto para aceitar virgula, ponto e milhares como cada um escreve

import React from 'react';
import { Submit } from '../../hooks/useSubmit';

interface AmountFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  form: Submit;
  placeholder?: string;
  isRequired?: boolean;
}

export const AmountField: React.FC<AmountFieldProps> = ({
  id,
  label,
  value,
  onChange,
  form,
  placeholder = '0,00',
  isRequired = true
}) => (
  <div className="field">
    <label htmlFor={id} className="field-label">
      {label} {isRequired && <span className="required" aria-hidden="true">*</span>}
    </label>
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      id={id}
      className="input"
      placeholder={placeholder}
      maxLength={20}
      {...form.describe(id)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={isRequired}
    />
  </div>
);
