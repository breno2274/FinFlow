// Tela de acesso com modo de demonstracao e informacoes sobre persistencia local

import React, { useState } from 'react';
import { Brand } from '../components/brand/Brand';

// Apresenta o formulario conceitual de autenticacao e direciona para o painel de controle
export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('usertest@exemplo.com');
  const [password, setPassword] = useState('demo12345');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    window.location.hash = '#/dashboard';
  };

  return (
    <main className="auth">
      <div className="auth-side">
        <Brand />
        <p className="display">
          <span className="line">Seu dinheiro,</span>
          <span className="line">organizado.</span>
        </p>
        <a href="#/" className="link">Voltar ao início</a>
      </div>

      <div className="auth-form">
        <h1 className="page-title"><span className="line">Entrar</span></h1>
        <p className="page-lead">Acompanhe despesas, receitas e objetivos.</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="auth-email" className="field-label">E-mail</label>
            <input
              type="email"
              id="auth-email"
              className="input"
              placeholder="voce@email.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password" className="field-label">Senha</label>
            <input
              type="password"
              id="auth-password"
              className="input"
              placeholder="Sua senha"
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary">Entrar</button>
        </form>

        <p className="auth-note">
          <strong>Esta tela é uma demonstração.</strong> Qualquer e-mail abre o painel, nenhuma senha é guardada e
          seus dados ficam só neste navegador.
        </p>
      </div>
    </main>
  );
};
