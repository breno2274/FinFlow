// Nome, aparencia, acesso a conta e destino dos dados

import React, { useState } from 'react';
import { clearRecords, getCategories, getProfile, getTransactions, saveProfile } from '../services/storage';
import { signOut } from '../services/session';
import { downloadSpreadsheet } from '../utils/spreadsheet';
import { applyTheme } from '../utils/theme';
import { PageHead } from '../components/layout/PageHead';
import { FormError } from '../components/forms/FormError';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { DeleteAccountModal } from '../components/modals/DeleteAccountModal';
import { PasswordModal } from '../components/modals/PasswordModal';
import { RecoveryModal } from '../components/modals/RecoveryModal';
import { Modal } from '../components/common/Modal';
import { useFinflowData } from '../hooks/useFinflowData';
import { useSubmit } from '../hooks/useSubmit';

type Dialog = 'clear' | 'password' | 'recovery' | 'everywhere' | 'delete';

export const SettingsPage: React.FC = () => {
  useFinflowData();
  const profile = getProfile();
  const transactions = getTransactions();

  const [name, setName] = useState(profile.name);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const preferences = useSubmit();
  const leaving = useSubmit();

  const isDark = profile.theme === 'dark';
  const closeDialog = () => setDialog(null);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return preferences.fail('Digite como quer ser chamado.', 'pref-username');
    preferences.submit(() => saveProfile({ name: name.trim() }), () => setFeedback('Nome salvo.'));
  };

  const handleToggleTheme = () => {
    preferences.submit(async () => {
      const saved = await saveProfile({ theme: isDark ? 'light' : 'dark' });
      applyTheme(saved.theme);
    });
  };

  const handleClear = async () => {
    await clearRecords();
    setFeedback('Transações, orçamentos e metas foram apagados.');
  };

  return (
    <div>
      <PageHead lines={['Configurações', 'e conta']} lead="Seu nome, sua senha e o que fazer com os seus dados." />

      <div className="split-grid">
        <section>
          <div className="panel-head">
            <h2 className="panel-title">Preferências</h2>
          </div>

          <form onSubmit={handleSaveName} noValidate>
            <div className="field">
              <label htmlFor="pref-username" className="field-label">Como quer ser chamado</label>
              <input
                type="text"
                id="pref-username"
                className="input"
                autoComplete="given-name"
                maxLength={60}
                {...preferences.describe('pref-username')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <span className="field-label">Aparência</span>
              <label className="toggle">
                <input type="checkbox" role="switch" checked={isDark} onChange={handleToggleTheme} />
                <span className="toggle-track" />
                <span>Modo escuro</span>
              </label>
            </div>

            <FormError form={preferences} />
            <button type="submit" className="btn btn-primary" disabled={preferences.isSaving}>Salvar nome</button>
          </form>

          <div className="account-panel">
            <div className="panel-head">
              <h2 className="panel-title">Sua conta</h2>
            </div>
            <div className="data-block">
              <h3>Acesso</h3>
              <p className="muted">Você entra com {profile.email} e continua conectado neste aparelho até sair.</p>
              <div className="page-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setDialog('password')}>Trocar senha</button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={leaving.isSaving}
                  onClick={() => leaving.submit(() => signOut())}
                >
                  {leaving.isSaving ? 'Saindo…' : 'Sair'}
                </button>
              </div>
              <FormError form={leaving} />
            </div>
            <div className="data-block">
              <h3>Se esquecer a senha</h3>
              <p className="muted">
                {profile.hasRecoveryCode
                  ? 'Use o código de recuperação que você guardou. Se perdeu o código, crie outro.'
                  : 'Você ainda não tem um código de recuperação. Sem ele, quem esquece a senha perde o acesso à conta.'}
              </p>
              <button type="button" className="btn btn-secondary" onClick={() => setDialog('recovery')}>
                {profile.hasRecoveryCode ? 'Criar outro código' : 'Criar código de recuperação'}
              </button>
            </div>
            <div className="data-block">
              <h3>Outros aparelhos</h3>
              <p className="muted">Perdeu o celular ou usou um computador emprestado? Saia de todos de uma vez.</p>
              <button type="button" className="btn btn-secondary" onClick={() => setDialog('everywhere')}>
                Sair de todos os aparelhos
              </button>
            </div>
          </div>
        </section>

        <section>
          <div className="panel-head">
            <h2 className="panel-title">Seus dados</h2>
          </div>

          <div className="data-block">
            <h3>Baixar suas transações</h3>
            <p className="muted">
              {transactions.length > 0
                ? 'Uma planilha que abre no Excel e no Google Planilhas. Guarde em lugar seguro: quem tiver o arquivo consegue ler.'
                : 'Quando você anotar a primeira transação, poderá baixar uma planilha com todas elas.'}
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={transactions.length === 0}
              onClick={() => downloadSpreadsheet(transactions, getCategories())}
            >
              Baixar planilha
            </button>
          </div>

          <div className="data-block is-danger">
            <h3>Recomeçar do zero</h3>
            <p className="muted">Apaga para sempre suas transações, orçamentos e metas. A conta e as categorias ficam.</p>
            <button type="button" className="btn btn-danger" onClick={() => setDialog('clear')}>Apagar tudo</button>
          </div>

          <div className="data-block is-danger">
            <h3>Excluir conta</h3>
            <p className="muted">Apaga a conta e tudo o que está nela, na hora e para sempre.</p>
            <button type="button" className="btn btn-danger" onClick={() => setDialog('delete')}>Excluir conta</button>
          </div>
        </section>
      </div>

      <ConfirmModal
        isOpen={dialog === 'clear'}
        onClose={closeDialog}
        onConfirm={handleClear}
        title="Apagar tudo?"
        message="Todas as suas transações, orçamentos e metas serão apagados para sempre."
        confirmText="Apagar tudo"
      />

      <ConfirmModal
        isOpen={dialog === 'everywhere'}
        onClose={closeDialog}
        onConfirm={() => signOut(true)}
        title="Sair de todos os aparelhos?"
        message="Você sai em todos, inclusive neste. Para voltar, entre de novo com a sua senha."
        confirmText="Sair de todos"
        isDanger={false}
      />

      <PasswordModal
        isOpen={dialog === 'password'}
        onClose={closeDialog}
        onChanged={() => setFeedback('Senha trocada. Nos outros aparelhos, entre de novo com a senha nova.')}
      />

      <RecoveryModal isOpen={dialog === 'recovery'} onClose={closeDialog} hasCode={profile.hasRecoveryCode} />

      <DeleteAccountModal isOpen={dialog === 'delete'} onClose={closeDialog} />

      <Modal
        isOpen={Boolean(feedback)}
        onClose={() => setFeedback(null)}
        title="Pronto"
        isMessage
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setFeedback(null)}>
            OK
          </button>
        }
      >
        <p>{feedback}</p>
      </Modal>
    </div>
  );
};
