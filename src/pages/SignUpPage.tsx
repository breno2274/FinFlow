// Cadastro de uma conta nova. Termina no codigo que devolve o acesso a quem esquecer a senha

import React, { useEffect, useState } from 'react';
import { AccessLayout } from '../components/layout/AccessLayout';
import { EmailField } from '../components/forms/EmailField';
import { FormError } from '../components/forms/FormError';
import { MIN_PASSWORD, PASSWORD_HINT, PasswordField } from '../components/forms/PasswordField';
import { RecoveryCode } from '../components/forms/RecoveryCode';
import { useSubmit } from '../hooks/useSubmit';
import { hasSavedSession, signUp } from '../services/session';
import { getSavedTheme } from '../utils/theme';

export const SignUpPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const form = useSubmit();

  useEffect(() => {
    if (hasSavedSession()) window.location.replace('#/dashboard');
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return form.fail('Digite como quer ser chamado.', 'signup-name');
    if (!email.trim()) return form.fail('Digite o seu e-mail.', 'signup-email');
    if (password.length < MIN_PASSWORD) {
      return form.fail(`A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`, 'signup-password');
    }
    form.submit(async () => {
      setRecoveryCode(await signUp({ name: name.trim(), email: email.trim(), password, theme: getSavedTheme() }));
    });
  };

  if (recoveryCode) {
    return (
      <AccessLayout
        title="Conta criada"
        lead="Guarde este código. Se você esquecer a senha, é com ele que você volta para a sua conta. Ele não aparece de novo."
      >
        <RecoveryCode code={recoveryCode} />
        <a href="#/dashboard" className="btn btn-primary">Já guardei, continuar</a>
      </AccessLayout>
    );
  }

  return (
    <AccessLayout title="Criar conta" lead="É grátis e funciona no celular e no computador.">
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="signup-name" className="field-label">Como quer ser chamado</label>
          <input
            type="text"
            id="signup-name"
            className="input"
            autoComplete="given-name"
            maxLength={60}
            {...form.describe('signup-name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <EmailField id="signup-email" value={email} onChange={setEmail} form={form} />
        <PasswordField
          id="signup-password"
          label="Senha"
          value={password}
          onChange={setPassword}
          form={form}
          autoComplete="new-password"
          hint={PASSWORD_HINT}
        />
        <FormError form={form} />
        <button type="submit" className="btn btn-primary" disabled={form.isSaving}>{form.isSaving ? 'Criando…' : 'Criar conta'}</button>
      </form>

      <p className="auth-note">
        Já tem conta? <a href="#/login" className="link">Entrar</a>
      </p>
    </AccessLayout>
  );
};
