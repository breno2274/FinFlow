// Entrada de quem ja tem conta, com atalho para a demonstracao

import React, { useState } from 'react';
import { AccessLayout } from '../components/layout/AccessLayout';
import { PasswordField } from '../components/forms/PasswordField';
import { useSubmit } from '../hooks/useSubmit';
import { openDemo, signIn, useSession } from '../services/session';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { notice } = useSession();
  const { isSaving, errorMsg, setErrorMsg, submit } = useSubmit();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Preencha o e-mail e a senha.');
      return;
    }
    submit(() => signIn(email.trim(), password), () => { window.location.hash = '#/dashboard'; });
  };

  return (
    <AccessLayout title="Entrar" lead="Acompanhe despesas, receitas e objetivos.">
      {notice && <p className="auth-notice" role="status">{notice}</p>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="auth-email" className="field-label">E-mail</label>
          <input
            type="email"
            id="auth-email"
            className="input"
            placeholder="voce@email.com"
            autoComplete="username"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <PasswordField label="Senha" value={password} onChange={setPassword} autoComplete="current-password" />
        {errorMsg && <div className="form-error" role="alert">{errorMsg}</div>}
        <button type="submit" className="btn btn-primary" disabled={isSaving}>{isSaving ? 'Entrando…' : 'Entrar'}</button>
      </form>

      <p className="auth-note">
        Ainda não tem conta? <a href="#/criar-conta" className="link">Criar conta</a>
        <br />
        Só quer conhecer? <a href="#/dashboard" className="link" onClick={openDemo}>Ver demonstração</a>
      </p>
    </AccessLayout>
  );
};
