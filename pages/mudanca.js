// Quem so viu a demonstracao vai direto para o endereco novo; quem lancou algo pode levar antes

const LISTS = ['categories', 'transactions', 'budgets', 'goals'];

function read(list) {
  try {
    const rows = JSON.parse(localStorage.getItem(`finflow_v1_${list}`) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

const data = Object.fromEntries(LISTS.map(list => [list, read(list)]));

// Os registros criados pela pessoa levavam o horario no identificador; os de exemplo, nao
const hasOwnData = LISTS.some(list => data[list].some(row => /-\d{12,}$/.test(String(row.id))));

if (hasOwnData) {
  const button = document.getElementById('download');
  button.hidden = false;
  document.getElementById('own').hidden = false;
  button.addEventListener('click', () => {
    const file = new Blob([JSON.stringify({ app: 'Finflow', ...data }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'finflow-backup.json';
    link.click();
    URL.revokeObjectURL(link.href);
  });
} else {
  location.replace(document.getElementById('go').href);
}
