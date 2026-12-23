// Preferencias, backup e, para quem tem conta, senha, sessoes e exclusao

import React, { useState } from 'react';
import { clearRecords, getCategories, getData, getProfile, getTransactions, replaceAllData, saveProfile } from '../services/storage';
import { buildBackup, parseBackup } from '../services/backup';
import { restoreDemo, signOut, useSession } from '../services/session';
import { exportTransactionsToCSV } from '../utils/csv';
import { getTodayISO } from '../utils/dates';
import { downloadFile } from '../utils/download';
import { applyTheme } from '../utils/theme';
import { PageHead } from '../components/layout/PageHead';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { DeleteAccountModal } from '../components/modals/DeleteAccountModal';
import { PasswordModal } from '../components/modals/PasswordModal';
import { Modal } from '../components/common/Modal';
import { useFinflowData } from '../hooks/useFinflowData';
import { useSubmit } from '../hooks/useSubmit';

type Dialog = 'clear' | 'demo' | 'restore' | 'password' | 'sessions' | 'delete';

// Uma conta no limite de registros gera cerca de 2 MB
const MAX_BACKUP_SIZE = 5 * 1024 * 1024;

export const SettingsPage: React.FC = () => {
  useFinflowData();
  const isAccount = useSession().mode === 'account';
  const profile = getProfile();

  const [name, setName] = useState(profile.name);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [backupText, setBackupText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const preferences = useSubmit();
  const leaving = useSubmit();

  const isDark = profile.theme === 'dark';
  const closeDialog = () => setDialog(null);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      preferences.setErrorMsg('Informe um nome de exibição.');
      return;
    }
    preferences.submit(() => saveProfile({ name: name.trim() }), () => setFeedback('Preferências salvas.'));
  };

  const handleToggleTheme = () => {
    preferences.submit(async () => {
      const saved = await saveProfile({ theme: isDark ? 'light' : 'dark' });
      applyTheme(saved.theme);
    });
  };

  const handleExportBackup = () => {
    downloadFile(`finflow-backup-${getTodayISO()}.json`, buildBackup(getData()), 'application/json');
  };

  const handleChooseBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_SIZE) {
      setFeedback('O arquivo é grande demais para ser um backup do Finflow.');
      return;
    }
    setBackupText(await file.text());
    setDialog('restore');
  };

  const handleRestoreBackup = async () => {
    await replaceAllData(parseBackup(backupText));
    setFeedback('Backup restaurado.');
  };

  const handleClear = async () => {
    await clearRecords();
    setFeedback('Transações, orçamentos e metas foram apagados.');
  };

  const handleRestoreDemo = async () => {
    restoreDemo();
    setName(getProfile().name);
    setFeedback('Dados de demonstração restaurados.');
  };

  return (
    <div>
      <PageHead
        lines={['Configurações', isAccount ? 'e conta' : 'e backup']}
        lead="Ajuste suas preferências e cuide dos seus dados."
      />

      <div className="split-grid">
        <section>
          <div className="panel-head">
            <h2 className="panel-title">Preferências</h2>
          </div>

          <form onSubmit={handleSavePreferences} noValidate>
            <div className="field">
              <label htmlFor="pref-username" className="field-label">Nome de exibição</label>
              <input
                type="text"
                id="pref-username"
                className="input"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <span className="field-hint">Aparece na saudação do painel.</span>
            </div>

            <div className="field">
              <span className="field-label">Tema visual da interface</span>
              <label className="toggle">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label="Alternar entre modo claro e modo escuro"
                  checked={isDark}
                  onChange={handleToggleTheme}
                />
                <span className="toggle-track" />
                <span>{isDark ? 'Modo escuro' : 'Modo claro'}</span>
              </label>
            </div>

            {preferences.errorMsg && <div className="form-error" role="alert">{preferences.errorMsg}</div>}
            <button type="submit" className="btn btn-primary" disabled={preferences.isSaving}>Salvar preferências</button>
          </form>

          {isAccount && (
            <div className="account-panel">
              <div className="panel-head">
                <h2 className="panel-title">Sua conta</h2>
              </div>
              <div className="data-block">
                <h3>Acesso</h3>
                <p className="muted">Você entra com {profile.email}.</p>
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
                {leaving.errorMsg && <div className="form-error" role="alert">{leaving.errorMsg}</div>}
              </div>
              <div className="data-block">
                <h3>Outros aparelhos</h3>
                <p className="muted">Perdeu o celular ou usou um computador emprestado? Encerre o acesso em todos de uma vez.</p>
                <button type="button" className="btn btn-secondary" onClick={() => setDialog('sessions')}>
                  Sair de todos os aparelhos
                </button>
              </div>
            </div>
          )}
        </section>

        <section>
          <div className="panel-head">
            <h2 className="panel-title">Seus dados</h2>
          </div>

          <div className="data-block">
            <h3>Backup e restauração</h3>
            <p className="muted">
              {isAccount
                ? 'Seus dados ficam na sua conta. Baixe uma cópia em JSON ou uma planilha em CSV quando quiser. O arquivo não é cifrado: guarde em lugar seguro.'
                : 'Na demonstração, os dados ficam apenas neste navegador. Exporte uma cópia em JSON para levar a uma conta.'}
            </p>
            <div className="page-actions">
              <button type="button" className="btn btn-secondary" onClick={handleExportBackup}>Exportar backup (.json)</button>
              <label className="btn btn-secondary">
                Restaurar backup (.json)
                <input type="file" className="sr-only" accept=".json" onChange={handleChooseBackup} />
              </label>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => exportTransactionsToCSV(getTransactions(), getCategories())}
              >
                Baixar extrato (.csv)
              </button>
            </div>
          </div>

          {!isAccount && (
            <div className="data-block">
              <h3>Dados de demonstração</h3>
              <p className="muted">Troca seus registros pelo conjunto inicial de exemplo, com transações e metas de teste.</p>
              <button type="button" className="btn btn-secondary" onClick={() => setDialog('demo')}>
                Restaurar dados de demonstração
              </button>
            </div>
          )}

          <div className="data-block is-danger">
            <h3>Apagar registros</h3>
            <p className="muted">Remove de vez todas as suas transações, orçamentos e metas. As categorias ficam.</p>
            <button type="button" className="btn btn-danger" onClick={() => setDialog('clear')}>
              Limpar todos os registros
            </button>
          </div>

          {isAccount && (
            <div className="data-block is-danger">
              <h3>Excluir conta</h3>
              <p className="muted">Apaga a conta e tudo o que está nela, na hora e sem volta.</p>
              <button type="button" className="btn btn-danger" onClick={() => setDialog('delete')}>Excluir conta</button>
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={dialog === 'clear'}
        onClose={closeDialog}
        onConfirm={handleClear}
        title="Limpar registros"
        message="Todas as suas transações, orçamentos e metas serão excluídos para sempre. Tem certeza?"
        confirmText="Limpar tudo"
      />

      <ConfirmModal
        isOpen={dialog === 'demo'}
        onClose={closeDialog}
        onConfirm={handleRestoreDemo}
        title="Restaurar demonstração"
        message="Deseja substituir seus registros atuais pelos dados originais de demonstração do Finflow?"
        confirmText="Restaurar demonstração"
        isDanger={false}
      />

      <ConfirmModal
        isOpen={dialog === 'restore'}
        onClose={closeDialog}
        onConfirm={handleRestoreBackup}
        title="Restaurar backup"
        message="As transações, categorias, orçamentos e metas que estão aqui serão trocados pelos do arquivo. Se quiser guardar os atuais, exporte um backup antes."
        confirmText="Trocar pelos do arquivo"
      />

      <ConfirmModal
        isOpen={dialog === 'sessions'}
        onClose={closeDialog}
        onConfirm={() => signOut(true)}
        title="Sair de todos os aparelhos"
        message="O acesso será encerrado em todos os aparelhos, inclusive neste. Para voltar, basta entrar com a sua senha."
        confirmText="Sair de todos"
        isDanger={false}
      />

      <PasswordModal
        isOpen={dialog === 'password'}
        onClose={closeDialog}
        onChanged={() => setFeedback('Senha trocada. Os outros aparelhos precisam entrar de novo.')}
      />

      <DeleteAccountModal isOpen={dialog === 'delete'} onClose={closeDialog} />

      <Modal
        isOpen={Boolean(feedback)}
        onClose={() => setFeedback(null)}
        title="Aviso"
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
