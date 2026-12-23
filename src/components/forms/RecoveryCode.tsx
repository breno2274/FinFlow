// Codigo de recuperacao, mostrado uma unica vez, com as formas de guardar

import React, { useState } from 'react';
import { downloadFile } from '../../utils/download';

export const RecoveryCode: React.FC<{ code: string }> = ({ code }) => {
  const [message, setMessage] = useState('');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Código copiado. Cole em um lugar seguro.');
    } catch {
      setMessage('Não deu para copiar. Baixe o arquivo ou anote o código.');
    }
  };

  const handleDownload = () => {
    downloadFile('finflow-codigo-de-recuperacao.txt', [
      `Código de recuperação do Finflow: ${code}`,
      '',
      `Se esquecer a senha, abra ${window.location.origin}/#/recuperar-senha e use este código.`,
      'Guarde em lugar seguro: ele permite trocar a senha da sua conta.'
    ].join('\r\n'), 'text/plain;charset=utf-8');
    setMessage('Arquivo baixado. Guarde em um lugar seguro.');
  };

  return (
    <div className="recovery">
      <p className="recovery-code">{code}</p>
      <div className="page-actions">
        <button type="button" className="btn btn-secondary" onClick={handleCopy}>Copiar código</button>
        <button type="button" className="btn btn-secondary" onClick={handleDownload}>Baixar em arquivo</button>
      </div>
      <p className="field-hint" role="status">{message}</p>
    </div>
  );
};
