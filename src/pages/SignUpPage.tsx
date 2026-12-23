// Cadastro de uma conta nova

import React, { useState } from 'react';
import { AccessLayout } from '../components/layout/AccessLayout';
import { MIN_PASSWORD, PASSWORD_HINT, PasswordField } from '../components/forms/PasswordField';
import { useSubmit } from '../hooks/useSubmit';
import { readOwnDemoData } from '../services/localRepository';
import { openDemo, signUp } from '../services/session';
import { getSavedTheme } from '../utils/theme';

export const SignUpPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hasDemo] = useState(() => readOwnDemoData() !== null);
  const [bringDemo, setBringDemo] = useState(false);
  const { isSaving, errorMsg, setErrorMsg, submit } = useSubmit();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg('Preencha o nome e o e-mail.');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setErrorMsg(`A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    submit(
      () => signUp({ name: name.trim(), email: email.trim(), password, theme: getSavedTheme(), bringDemo }),
      () => { window.location.hash = '#/dashboard'; }
    );
  };

  return (
    <AccessLayout title="Criar conta" lead="Seus lançamentos em qualquer aparelho.">
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="signup-name" className="field-label">Como quer ser chamado</label>
          <input
            type="text"
            id="signup-name"
            className="input"
            autoComplete="given-name"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="signup-email" className="field-label">E-mail</label>
          <input
            type="email"
            id="signup-email"
            className="input"
            placeholder="voce@email.com"
            autoComplete="username"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <PasswordField label="Senha" value={password} onChange={setPassword} autoComplete="new-password" hint={PASSWORD_HINT} />

        {hasDemo && (
          <label className="check">
            <input type="checkbox" checked={bringDemo} onChange={(e) => setBringDemo(e.target.checked)} />
            <span>Levar para a conta o que está na demonstração, incluindo os exemplos</span>
          </label>
        )}

        {errorMsg && <div className="form-error" role="alert">{errorMsg}</div>}
        <button type="submit" className="btn btn-primary" disabled={isSaving}>{isSaving ? 'Criando…' : 'Criar conta'}</button>
      </form>

      <p className="auth-note">
        <strong>Guarde bem a senha.</strong> Ainda não há recuperação por e-mail: sem ela, não dá para abrir a conta.
        <br />
        Já tem conta? <a href="#/login" className="link">Entrar</a>
        <br />
        Só quer conhecer? <a href="#/dashboard" className="link" onClick={openDemo}>Ver demonstração</a>
      </p>
    </AccessLayout>
  );
};
