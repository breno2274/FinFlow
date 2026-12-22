// Escolha entre despesa e receita com botoes de opcao nativos, que respondem as setas do teclado

import React, { useId } from 'react';
import { TransactionType } from '../../types';

interface TypeSwitchProps {
  legend: string;
  value: TransactionType;
  onChange: (type: TransactionType) => void;
}

export const TypeSwitch: React.FC<TypeSwitchProps> = ({ legend, value, onChange }) => {
  const name = useId();
  return (
    <fieldset className="field">
      <legend className="field-label">{legend}</legend>
      <div className="type-switch">
        <label className="is-out">
          <input type="radio" name={name} checked={value === 'despesa'} onChange={() => onChange('despesa')} />
          Despesa
        </label>
        <label>
          <input type="radio" name={name} checked={value === 'receita'} onChange={() => onChange('receita')} />
          Receita
        </label>
      </div>
    </fieldset>
  );
};
