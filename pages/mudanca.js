// Quem so viu os exemplos vai direto para o endereco novo; quem anotou algo pode baixar uma planilha antes

function read(list) {
  try {
    const rows = JSON.parse(localStorage.getItem(`finflow_v1_${list}`) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

// O apostrofo impede o Excel de executar como formula um texto que comeca com estes sinais
function toCell(value) {
  const text = String(value ?? '');
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}

function buildSpreadsheet(transactions) {
  const names = new Map(read('categories').map(category => [category.id, category.name]));
  const rows = transactions.map(row => [
    String(row.date).split('-').reverse().join('/'),
    row.description,
    names.get(row.categoryId),
    row.type === 'receita' ? 'Receita' : 'Despesa',
    Number(row.amount).toFixed(2).replace('.', ','),
    row.notes
  ]);
  const header = ['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor (R$)', 'Observações'];
  // A marca no comeco faz o Excel reconhecer os acentos
  return '\uFEFF' + [header, ...rows].map(row => row.map(toCell).join(';')).join('\r\n');
}

// O que a pessoa anotou levava o horario no identificador; os exemplos, nao
const own = read('transactions').filter(row => /-\d{12,}$/.test(String(row?.id)));

if (own.length > 0) {
  const button = document.getElementById('download');
  button.hidden = false;
  document.getElementById('own').hidden = false;
  button.addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([buildSpreadsheet(own)], { type: 'text/csv;charset=utf-8' }));
    link.download = 'finflow-transacoes.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  });
} else {
  location.replace(document.getElementById('go').href);
}
