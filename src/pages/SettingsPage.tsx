// Configuracoes do usuario, alternancia de tema visual e gerenciamento de backups locais

import React, { useState, useEffect } from 'react';
import {
  getPreferences,
  savePreferences,
  exportBackupJSON,
  importBackupJSON,
  resetToDemo,
  clearAllData,
  getTransactions,
  getCategories
} from '../services/storage';
import { exportTransactionsToCSV } from '../utils/csv';
import { PageHead } from '../components/layout/PageHead';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { Modal } from '../components/common/Modal';
import { useFinflowData } from '../hooks/useFinflowData';

// Controla preferencias visuais, exportacao e importacao de backups em JSON e CSV
export const SettingsPage: React.FC = () => {
  useFinflowData();

  const currentPrefs = getPreferences();
  const [userName, setUserName] = useState(currentPrefs.userName || 'UserTest');
  const [currency, setCurrency] = useState(currentPrefs.currency || 'BRL');
  const [dateFormat, setDateFormat] = useState(currentPrefs.dateFormat || 'DD/MM/AAAA');
  const [isDark, setIsDark] = useState(currentPrefs.theme === 'dark');

  // Modais de confirmacao e avisos
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Sincroniza o atributo data-theme no elemento raiz do documento
  useEffect(() => {
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [isDark]);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    savePreferences({
      userName: userName.trim() || 'UserTest',
      currency,
      dateFormat,
      theme: isDark ? 'dark' : 'light'
    });
    setFeedbackMessage('Preferências salvas com sucesso!');
  };

  const handleToggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    savePreferences({
      ...currentPrefs,
      theme: nextDark ? 'dark' : 'light'
    });
  };

  const handleExportBackup = () => {
    const jsonStr = exportBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = importBackupJSON(content);
      setFeedbackMessage(res.message);
      if (res.success) {
        const updated = getPreferences();
        setUserName(updated.userName);
        setIsDark(updated.theme === 'dark');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCSV = () => {
    const txs = getTransactions();
    const cats = getCategories();
    exportTransactionsToCSV(txs, cats);
  };

  const handleConfirmClear = () => {
    clearAllData();
    setFeedbackMessage('Todos os dados foram excluídos com sucesso.');
  };

  const handleConfirmReset = () => {
    resetToDemo();
    setFeedbackMessage('Dados de demonstração restaurados com sucesso.');
  };

  return (
    <div>
      <PageHead lines={['Configurações', 'e backup']} lead="Ajuste suas preferências e proteja seus dados contra perda acidental." />

      <div className="split-grid">
        <section>
          <div className="panel-head">
            <h2 className="panel-title">Preferências</h2>
          </div>

          <form onSubmit={handleSavePreferences}>
            <div className="field">
              <label htmlFor="pref-username" className="field-label">Nome de exibição</label>
              <input
                type="text"
                id="pref-username"
                className="input"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                required
              />
              <span className="field-hint">Aparece na saudação do painel.</span>
            </div>

            <div className="field">
              <label htmlFor="pref-currency" className="field-label">Moeda padrão</label>
              <select id="pref-currency" className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="BRL">Real brasileiro (BRL)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="pref-dateformat" className="field-label">Formato de data</label>
              <select id="pref-dateformat" className="input" value={dateFormat} onChange={(e) => setDateFormat(e.target.value)}>
                <option value="DD/MM/AAAA">DD/MM/AAAA</option>
              </select>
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

            <button type="submit" className="btn btn-primary">Salvar preferências</button>
          </form>
        </section>

        <section>
          <div className="panel-head">
            <h2 className="panel-title">Seus dados</h2>
          </div>

          <div className="data-block">
            <h3>Backup e restauração</h3>
            <p className="muted">
              Seus dados ficam gravados apenas neste navegador. Exporte cópias em JSON ou planilhas em CSV regularmente.
            </p>
            <div className="page-actions">
              <button type="button" className="btn btn-secondary" onClick={handleExportBackup}>Exportar backup (.json)</button>
              <label className="btn btn-secondary">
                Restaurar backup (.json)
                <input type="file" className="sr-only" accept=".json" onChange={handleImportFile} />
              </label>
              <button type="button" className="btn btn-secondary" onClick={handleExportCSV}>Baixar extrato (.csv)</button>
            </div>
          </div>

          <div className="data-block">
            <h3>Dados de demonstração</h3>
            <p className="muted">Troca seus registros pelo conjunto inicial de exemplo, com transações e metas de teste.</p>
            <button type="button" className="btn btn-secondary" onClick={() => setIsResetModalOpen(true)}>
              Restaurar dados de demonstração
            </button>
          </div>

          <div className="data-block is-danger">
            <h3>Apagar tudo</h3>
            <p className="muted">Remove de vez todas as suas transações, orçamentos e metas deste navegador.</p>
            <button type="button" className="btn btn-danger" onClick={() => setIsClearModalOpen(true)}>
              Limpar todos os dados
            </button>
          </div>
        </section>
      </div>

      <ConfirmModal
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        onConfirm={handleConfirmClear}
        title="Limpeza total de dados"
        message="Atenção: todos os seus lançamentos, orçamentos e metas serão permanentemente excluídos do dispositivo. Tem certeza que deseja prosseguir?"
        confirmText="Limpar tudo"
      />

      <ConfirmModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={handleConfirmReset}
        title="Restaurar demonstração"
        message="Deseja substituir seus registros atuais pelos dados originais de demonstração do Finflow?"
        confirmText="Restaurar demonstração"
        isDanger={false}
      />

      <Modal
        isOpen={Boolean(feedbackMessage)}
        onClose={() => setFeedbackMessage(null)}
        title="Aviso"
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setFeedbackMessage(null)}>
            OK
          </button>
        }
      >
        <p>{feedbackMessage}</p>
      </Modal>
    </div>
  );
};

