// Senha nova para quem esqueceu a atual, com o codigo guardado no cadastro

import React, { useState } from 'react';
import { AccessLayout } from '../components/layout/AccessLayout';
import { EmailField } from '../components/forms/EmailField';
import { FormError } from '../components/forms/FormError';
import { MIN_PASSWORD, PASSWORD_HINT, PasswordField } from '../components/forms/PasswordField';
import { RecoveryCode } from '../components/forms/RecoveryCode';
import { useSubmit } from '../hooks/useSubmit';
import { recoverAccount } from '../services/session';

export const RecoverPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [nextCode, setNextCode] = useState('');
  const form = useSubmit();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return form.fail('Digite o seu e-mail.', 'recover-email');
    if (!code.trim()) return form.fail('Digite o código de recuperação.', 'recover-code');
    if (password.length < MIN_PASSWORD) {
      return form.fail(`A senha nova precisa ter pelo menos ${MIN_PASSWORD} caracteres.`, 'recover-password');
    }
    form.submit(async () => setNextCode(await recoverAccount(email.trim(), code, password)));
  };

  if (nextCode) {
    return (
      <AccessLayout
        title="Senha trocada"
        lead="O código que você usou não vale mais. Guarde este no lugar dele: ele não aparece de novo."
      >
        <RecoveryCode code={nextCode} />
        <a href="#/login" className="btn btn-primary">Já guardei, entrar</a>
      </AccessLayout>
    );
  }

  return (
    <AccessLayout title="Senha nova" lead="Use o código de recuperação que você guardou ao criar a conta.">
      <form onSubmit={handleSubmit} noValidate>
        <EmailField id="recover-email" value={email} onChange={setEmail} form={form} />
        <div className="field">
          <label htmlFor="recover-code" className="field-label">Código de recuperação</label>
          <input
            type="text"
            id="recover-code"
            className="input"
            placeholder="XXXX-XXXX-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={40}
            {...form.describe('recover-code', 'recover-code-hint')}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <span id="recover-code-hint" className="field-hint">São 16 letras e números. Pode digitar com ou sem os traços.</span>
        </div>
        <PasswordField
          id="recover-password"
          label="Senha nova"
          value={password}
          onChange={setPassword}
          form={form}
          autoComplete="new-password"
          hint={PASSWORD_HINT}
        />
        <FormError form={form} />
        <button type="submit" className="btn btn-primary" disabled={form.isSaving}>{form.isSaving ? 'Trocando…' : 'Trocar a senha'}</button>
      </form>

      <p className="auth-note">
        Lembrou a senha? <a href="#/login" className="link">Entrar</a>
        <br />
        Sem a senha e sem o código, não há como abrir a conta.
      </p>
    </AccessLayout>
  );
};
