// So deixa ver as telas internas quem entrou na conta. Quem ja tinha entrado passa direto

import React, { useEffect, useRef, useState } from 'react';
import { Brand } from '../brand/Brand';
import { resumeSession, useSession } from '../../services/session';

// Passado este tempo, o mais provavel e que o servidor esteja acordando
const SLOW_AFTER = 4_000;

export const SessionGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { status, notice } = useSession();
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => { resumeSession(); }, []);

  // Sem conta aberta, a entrada toma o lugar desta tela no historico, para o botao Voltar nao cair aqui de novo
  const wasActive = useRef(false);
  useEffect(() => {
    if (status !== 'closed') wasActive.current = true;
    else if (wasActive.current) window.location.replace('#/login');
  }, [status]);

  useEffect(() => {
    setIsSlow(false);
    if (status !== 'opening') return;
    const timer = window.setTimeout(() => setIsSlow(true), SLOW_AFTER);
    return () => window.clearTimeout(timer);
  }, [status]);

  if (status === 'open') return children;

  return (
    <main className="gate">
      <Brand />
      {status === 'failed' ? (
        <div role="alert">
          <h1 className="panel-title">Não deu para abrir a sua conta</h1>
          <p className="muted">{notice} Seus dados continuam guardados.</p>
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={resumeSession}>Tentar de novo</button>
            <a href="#/" className="btn btn-secondary">Voltar ao início</a>
          </div>
        </div>
      ) : (
        <div role="status">
          <h1 className="panel-title">Abrindo sua conta…</h1>
          {isSlow && <p className="muted">Está demorando mais que o normal. Pode levar até um minuto.</p>}
        </div>
      )}
    </main>
  );
};
