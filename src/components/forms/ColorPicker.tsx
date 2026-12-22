// Selecao de cor para categorias e metas

import React, { useId } from 'react';
import { PALETTE, displayColor } from '../../utils/colors';

interface ColorPickerProps {
  legend: string;
  value: string;
  onChange: (color: string) => void;
}

// Uma cor que veio de backup e nao esta na paleta continua disponivel como opcao
export const ColorPicker: React.FC<ColorPickerProps> = ({ legend, value, onChange }) => {
  const name = useId();
  const current = displayColor(value);
  const options = PALETTE.some(c => c.value === current)
    ? PALETTE
    : [{ value: current, name: 'Cor atual' }, ...PALETTE];

  return (
    <fieldset className="field">
      <legend className="field-label">{legend}</legend>
      <div className="swatches">
        {options.map(c => (
          <label key={c.value} className="swatch" title={c.name}>
            <input
              type="radio"
              name={name}
              aria-label={c.name}
              checked={current === c.value}
              onChange={() => onChange(c.value)}
            />
            <span style={{ backgroundColor: c.value }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
};
