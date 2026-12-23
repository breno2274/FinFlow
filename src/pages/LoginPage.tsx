// Entrada de quem ja tem conta

import React, { useEffect, useState } from 'react';
import { AccessLayout } from '../components/layout/AccessLayout';
import { EmailField } from '../components/forms/EmailField';
import { FormError } from '../components/forms/FormError';
import { PasswordField } from '../components/forms/PasswordField';
import { useSubmit } from '../hooks/useSubmit';
import { hasSavedSession, resumeQuietly, signIn, useSession } from '../services/session';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { status, notice } = useSession();
  const form = useSubmit();

  // Quem ja estava conectado neste navegador nao precisa digitar nada. Um recado indica que a pessoa acabou de sair
  useEffect(() => {
    if (!hasSavedSession() && !notice) resumeQuietly();
  }, []);

  useEffect(() => {
    if (status === 'open' || hasSavedSession()) window.location.replace('#/dashboard');
  }, [status]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return form.fail('Digite o seu e-mail.', 'login-email');
    if (!password) return form.fail('Digite a sua senha.', 'login-password');
    form.submit(() => signIn(email.trim(), password));
  };

  return (
    <AccessLayout title="Entrar" lead="Acompanhe o que entra, o que sai e o que fica.">
      {notice && <p className="auth-notice" role="status">{notice}</p>}

      <form onSubmit={handleSubmit} noValidate>
        <EmailField id="login-email" value={email} onChange={setEmail} form={form} />
        <PasswordField
          id="login-password"
          label="Senha"
          value={password}
          onChange={setPassword}
          form={form}
          autoComplete="current-password"
          hint="Você continua conectado neste aparelho até sair."
        />
        <FormError form={form} />
        <button type="submit" className="btn btn-primary" disabled={form.isSaving}>{form.isSaving ? 'Entrando…' : 'Entrar'}</button>
      </form>

      <p className="auth-note">
        Esqueceu a senha? <a href="#/recuperar-senha" className="link">Criar uma senha nova</a>
        <br />
        Ainda não tem conta? <a href="#/criar-conta" className="link">Criar conta</a>
      </p>
    </AccessLayout>
  );
};
