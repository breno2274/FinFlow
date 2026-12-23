// Antes de mostrar as telas internas, abre a conta ou a demonstracao de quem chegou

import React, { useEffect, useRef, useState } from 'react';
import { Brand } from '../brand/Brand';
import { dismissNotice, openDemo, resumeSession, useSession } from '../../services/session';

// Passado este tempo, o mais provavel e que o servidor esteja acordando
const SLOW_AFTER = 4_000;

export const SessionGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { status, notice } = useSession();
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => { resumeSession(); }, []);

  // Sessao encerrada com o aplicativo aberto volta para a entrada, que explica o motivo
  const wasActive = useRef(false);
  useEffect(() => {
    if (status !== 'closed') wasActive.current = true;
    else if (wasActive.current) window.location.hash = '#/login';
  }, [status]);

  useEffect(() => {
    setIsSlow(false);
    if (status !== 'opening') return;
    const timer = window.setTimeout(() => setIsSlow(true), SLOW_AFTER);
    return () => window.clearTimeout(timer);
  }, [status]);

  if (status === 'open') {
    return (
      <>
        {notice && (
          <div className="notice" role="alert">
            <p>{notice}</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={dismissNotice}>Entendi</button>
          </div>
        )}
        {children}
      </>
    );
  }

  return (
    <main className="gate">
      <Brand />
      {status === 'failed' ? (
        <div role="alert">
          <h1 className="panel-title">Não deu para abrir a sua conta</h1>
          <p className="muted">{notice} Seus dados continuam guardados.</p>
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={resumeSession}>Tentar de novo</button>
            <button type="button" className="btn btn-secondary" onClick={openDemo}>Ver demonstração</button>
          </div>
        </div>
      ) : (
        <div role="status">
          <h1 className="panel-title">Abrindo sua conta…</h1>
          {isSlow && <p className="muted">O servidor estava descansando. Ele leva até um minuto para acordar.</p>}
        </div>
      )}
    </main>
  );
};
