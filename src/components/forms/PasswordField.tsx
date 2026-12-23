// Campo de senha com botao para conferir o que foi digitado

import React, { useId, useState } from 'react';

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  // Ajuda o gerenciador de senhas a saber se guarda uma nova ou preenche a atual
  autoComplete: 'current-password' | 'new-password';
  hint?: string;
}

export const PasswordField: React.FC<PasswordFieldProps> = ({ label, value, onChange, autoComplete, hint }) => {
  const id = useId();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="password-input">
        <input
          type={isVisible ? 'text' : 'password'}
          id={id}
          className="input"
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={128}
          aria-describedby={hint ? `${id}-hint` : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
        />
        <button
          type="button"
          className="link"
          aria-label={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
          onClick={() => setIsVisible(!isVisible)}
        >
          {isVisible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {hint && <span id={`${id}-hint`} className="field-hint">{hint}</span>}
    </div>
  );
};

// O servidor confere de novo, inclusive se a senha ja vazou em outro site
export const PASSWORD_HINT = 'Pelo menos 10 caracteres. Uma frase curta funciona bem.';
export const MIN_PASSWORD = 10;
