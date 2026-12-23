// Site inteiro sem as telas: entrada, dados da conta, saida e recuperacao da senha

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinflowData } from '../types';

type Reply = { status: number; body?: unknown } | Error;

const saved = new Map<string, string>();
let replies: Array<(method: string, path: string, body: unknown) => Reply | undefined>;
let requests: string[];

const accountData = {
  profile: { name: 'Ana', email: 'ana@exemplo.com', theme: 'light', hasRecoveryCode: true },
  categories: [{ id: 'cat-1', name: 'Casa', type: 'despesa', color: '#112233' }],
  transactions: [{ id: 'tx-1', description: 'Segredo', amountCents: 1990, type: 'despesa', categoryId: 'cat-1', date: '2026-12-23', notes: null }],
  budgets: [{ id: 'bg-1', categoryId: 'cat-1', limitCents: 2000, month: '2026-12' }],
  goals: []
};

// Os mesmos dados no formato das telas
const accountDataInSite: FinflowData = {
  profile: { name: 'Ana', email: 'ana@exemplo.com', theme: 'light', hasRecoveryCode: true },
  categories: [{ id: 'cat-1', name: 'Casa', type: 'despesa', color: '#112233' }],
  transactions: [],
  budgets: [{ id: 'bg-1', categoryId: 'cat-1', limitAmount: 100, monthKey: '2026-12' }],
  goals: []
};

async function load() {
  vi.resetModules();
  return {
    storage: await import('./storage'),
    session: await import('./session'),
    transactions: await import('./transactionService'),
    budgets: await import('./budgetService'),
    categories: await import('./categoryService'),
    goals: await import('./goalService')
  };
}

const answer = (method: string, path: string, reply: Reply) =>
  replies.push((m, p) => (m === method && p === path ? reply : undefined));

beforeEach(() => {
  saved.clear();
  replies = [];
  requests = [];
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key)
  });
  vi.stubGlobal('document', { documentElement: { setAttribute: () => {}, removeAttribute: () => {} } });
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const path = url.replace('/api', '');
    requests.push(`${init.method} ${path}`);
    for (const reply of replies) {
      const result = reply(init.method!, path, init.body);
      if (result instanceof Error) throw result;
      if (result) return new Response(result.body === undefined ? null : JSON.stringify(result.body), { status: result.status });
    }
    return new Response(null, { status: 204 });
  });
});

const signedIn = async () => {
  const site = await load();
  answer('POST', '/account/login', { status: 200, body: accountData });
  await site.session.signIn('ana@exemplo.com', 'x');
  return site;
};

describe('regras antes de enviar', () => {
  it('recusa repetidos e categoria em uso sem falar com o servidor', async () => {
    const { budgets, categories } = await signedIn();
    requests = [];

    await expect(budgets.createBudget({ categoryId: 'cat-1', limitAmount: 1, monthKey: '2026-12' })).rejects.toThrow('Já existe um orçamento');
    await expect(categories.createCategory({ name: ' CASA', type: 'despesa', color: '#000000' })).rejects.toThrow('Já existe uma categoria');
    await expect(categories.deleteCategory('cat-1')).rejects.toThrow('tem transações');
    await expect(categories.updateCategory('cat-1', { name: 'Casa', type: 'receita', color: '#000000' })).rejects.toThrow('já está em uso');
    expect(requests).toEqual([]);
  });
});

describe('conta', () => {
  it('nunca grava dados da conta no navegador', async () => {
    const { session, storage } = await load();
    answer('POST', '/account/login', { status: 200, body: accountData });
    await session.signIn('ana@exemplo.com', 'senha bem secreta');

    expect(storage.getTransactions()[0].amount).toBe(19.9);
    const everything = [...saved.entries()].flat().join(' ');
    for (const secret of ['Segredo', 'Ana', 'ana@exemplo.com', 'senha bem secreta', 'Casa']) expect(everything).not.toContain(secret);
    expect([...saved.keys()].sort()).toEqual(['finflow_mode', 'finflow_theme']);
  });

  it('sair esvazia a memoria e avisa o servidor', async () => {
    const { session, storage } = await load();
    answer('POST', '/account/login', { status: 200, body: accountData });
    await session.signIn('ana@exemplo.com', 'x');
    await session.signOut();

    expect(requests).toContain('POST /account/logout');
    expect([storage.getProfile().name, storage.getTransactions(), storage.getCategories()]).toEqual(['', [], []]);
    expect(saved.has('finflow_mode')).toBe(false);
  });

  it('a tela so muda quando o servidor confirma', async () => {
    const { session, storage, transactions } = await load();
    answer('POST', '/account/login', { status: 200, body: accountData });
    await session.signIn('ana@exemplo.com', 'x');
    answer('DELETE', '/transactions/tx-1', { status: 503, body: { title: 'Tente depois.', code: 'unavailable' } });

    await expect(transactions.deleteTransaction('tx-1')).rejects.toThrow('Tente depois.');
    expect(storage.getTransactions()).toHaveLength(1);
  });

  it('sessao encerrada fecha a conta e explica', async () => {
    const { session, storage, transactions } = await load();
    answer('POST', '/account/login', { status: 200, body: accountData });
    await session.signIn('ana@exemplo.com', 'x');
    answer('DELETE', '/transactions/tx-1', { status: 401, body: { title: 'Entre na sua conta.', code: 'signed_out' } });

    await expect(transactions.deleteTransaction('tx-1')).rejects.toThrow();
    expect(session.getSession()).toMatchObject({ status: 'closed', notice: 'Seu acesso terminou. Entre de novo para continuar.' });
    expect(storage.getTransactions()).toEqual([]);
  });

  it('erro inesperado do servidor nao mostra detalhes', async () => {
    const { session } = await load();
    replies.push(() => ({ status: 500, body: { stack: 'at Finflow.Api' } }));
    await expect(session.signIn('ana@exemplo.com', 'x')).rejects.toThrow('O Finflow não respondeu');
  });

  it('espera o servidor acordar ao reabrir a conta', async () => {
    saved.set('finflow_mode', 'account');
    const { session } = await load();
    let attempts = 0;
    replies.push((_method, path) => {
      if (path !== '/data') return undefined;
      attempts += 1;
      return attempts < 3 ? { status: 503 } : { status: 200, body: accountData };
    });
    vi.useFakeTimers();
    try {
      const opening = session.resumeSession();
      await vi.advanceTimersByTimeAsync(10_000);
      await opening;
    } finally {
      vi.useRealTimers();
    }
    expect(attempts).toBe(3);
    expect(session.getSession()).toMatchObject({ status: 'open' });
  });

  it('quem ja entrou volta direto, mesmo se o navegador apagou o sinal guardado', async () => {
    saved.set('finflow_demo', '{}');
    answer('GET', '/data', { status: 200, body: accountData });
    const { session, storage } = await load();
    expect(session.hasSavedSession()).toBe(false);

    await session.resumeSession();
    expect(session.getSession().status).toBe('open');
    expect(session.hasSavedSession()).toBe(true);
    expect(storage.getTransactions()).toHaveLength(1);
    // Exemplos que versoes antigas deixavam guardados
    expect(saved.has('finflow_demo')).toBe(false);
  });

  it('visitante sem conta aberta e levado a entrar', async () => {
    answer('GET', '/data', { status: 401, body: { title: 'Entre na sua conta.', code: 'signed_out' } });
    const { session } = await load();
    await session.resumeSession();
    expect(session.getSession()).toEqual({ status: 'closed', notice: 'Entre na sua conta ou crie uma para usar o Finflow.' });
  });

  it('a tela de entrada procura a conta sem mostrar aviso', async () => {
    answer('GET', '/data', { status: 401, body: { title: 'Entre na sua conta.', code: 'signed_out' } });
    const { session } = await load();
    await session.resumeQuietly();
    expect(session.getSession()).toEqual({ status: 'closed', notice: null });
  });

  it('demonstracao de versoes antigas nao conta como conta aberta', async () => {
    saved.set('finflow_mode', 'demo');
    expect((await load()).session.hasSavedSession()).toBe(false);
  });
});

describe('codigo de recuperacao', () => {
  it('o cadastro entrega o codigo, que nao fica guardado', async () => {
    answer('POST', '/account/register', { status: 200, body: { recoveryCode: 'AAAA-BBBB-CCCC-DDDD', data: accountData } });
    const { session } = await load();
    const code = await session.signUp({ name: 'Ana', email: 'ana@exemplo.com', password: 'uma frase longa', theme: 'light' });

    expect(code).toBe('AAAA-BBBB-CCCC-DDDD');
    expect(session.getSession().status).toBe('open');
    expect([...saved.values()].join()).not.toContain(code);
  });

  it('recuperar devolve o codigo seguinte e pede para entrar', async () => {
    answer('POST', '/account/recover', { status: 200, body: { recoveryCode: 'EEEE-FFFF-GGGG-HHHH' } });
    const { session } = await load();

    expect(await session.recoverAccount('ana@exemplo.com', 'AAAA-BBBB-CCCC-DDDD', 'outra frase longa')).toBe('EEEE-FFFF-GGGG-HHHH');
    expect(session.getSession()).toEqual({ status: 'closed', notice: 'Senha trocada. Entre com a senha nova.' });
    expect(session.hasSavedSession()).toBe(false);
  });

  it('criar um codigo atualiza a tela de configuracoes', async () => {
    const { session, storage } = await signedIn();
    storage.openData({ ...accountDataInSite, profile: { ...accountDataInSite.profile, hasRecoveryCode: false } });
    answer('POST', '/account/recovery-code', { status: 200, body: { recoveryCode: 'AAAA-BBBB-CCCC-DDDD' } });

    await session.createRecoveryCode('x');
    expect(storage.getProfile().hasRecoveryCode).toBe(true);
  });
});

describe('contas do painel', () => {
  const add = (site: Awaited<ReturnType<typeof load>>, amount: number, date: string, type: 'receita' | 'despesa' = 'despesa') => {
    const transaction = { id: `${date}-${amount}`, description: 'x', amount, type, categoryId: 'cat-1', date };
    site.storage.openData({ ...accountDataInSite, transactions: [...site.storage.getTransactions(), transaction] });
  };

  it('compara o saldo com o mes anterior em reais, so quando ha com o que comparar', async () => {
    const site = await load();
    add(site, 100, '2026-12-05', 'receita');
    expect(site.transactions.calculateSummary('2026-12').balanceChange).toBeNull();

    add(site, 40, '2026-11-05');
    expect(site.transactions.calculateSummary('2026-12').balanceChange).toBe(140);
    expect(site.transactions.calculateSummary('todos').balanceChange).toBeNull();
  });

  it.each([
    [79, 'normal'],
    [80, 'warning'],
    [99.99, 'warning'],
    [100, 'warning'],
    [100.01, 'exceeded']
  ])('gasto de %d em um limite de 100 fica %s', async (spent, status) => {
    const site = await load();
    add(site, spent, '2026-12-05');
    expect(site.budgets.getBudgetsWithUsage('2026-12')[0].status).toBe(status);
  });

  // 0,1 + 0,2 no computador da 0,30000000000000004, e o painel mostrava "-R$ 0,00" em vermelho
  it('entrou e saiu o mesmo valor: o saldo e zero, sem sobra de arredondamento', async () => {
    const site = await load();
    add(site, 0.3, '2026-12-01', 'receita');
    add(site, 0.1, '2026-12-02');
    add(site, 0.2, '2026-12-03');

    const summary = site.transactions.calculateSummary('todos');
    expect(summary).toMatchObject({ income: 0.3, expense: 0.3 });
    expect(Object.is(summary.balance, 0)).toBe(true);

    vi.useFakeTimers({ now: new Date(2026, 11, 23) });
    try {
      const reports = await import('./reportService');
      expect(Object.is(reports.getReportKPIs(6).netSavings, 0)).toBe(true);
      expect(reports.getCategoryExpenseDistribution(6)[0].amount).toBe(0.3);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    [99.6, 99],
    [100, 100],
    [100.01, 101]
  ])('gasto de %d em um limite de 100 mostra %d por cento', async (spent, percentage) => {
    const site = await load();
    add(site, spent, '2026-12-05');
    expect(site.budgets.getBudgetsWithUsage('2026-12')[0].percentage).toBe(percentage);
  });
});

describe('metas', () => {
  const goal = (currentAmount: number, targetAmount = 1000) => ({ id: `${currentAmount}`, name: 'x', currentAmount, targetAmount, targetDate: '', color: '#112233' });

  it.each([
    [0, 0, false],
    [996, 99, false],
    [999.99, 99, false],
    [1000, 100, true],
    [1500, 100, true]
  ])('com %d de 1000 guardados mostra %d por cento, concluida: %s', async (current, percentage, isDone) => {
    const { goals } = await load();
    expect(goals.getGoalProgress(goal(current))).toEqual({ percentage, isDone });
  });

  it('o que sobra em uma meta nao completa a outra', async () => {
    const site = await load();
    site.storage.openData({ ...accountDataInSite, goals: [goal(2000), goal(0)] });
    expect(site.transactions.calculateSummary('todos').goalsPercent).toBe(50);
  });
});

describe('lista de transacoes', () => {
  const withMany = async () => {
    const site = await load();
    const transactions = Array.from({ length: 25 }, (_, i) => ({
      id: `tx-${i}`, description: i === 0 ? 'Farmácia São João' : `Compra ${i}`, amount: 1, type: 'despesa' as const, categoryId: 'cat-1', date: i < 5 ? '2026-11-01' : '2026-12-01'
    }));
    site.storage.openData({ ...accountDataInSite, transactions });
    return site;
  };

  it('a planilha recebe todas as paginas do que esta filtrado', async () => {
    const { transactions } = await withMany();
    expect(transactions.listTransactions({}).items).toHaveLength(10);
    expect(transactions.filterTransactions({})).toHaveLength(25);
    expect(transactions.filterTransactions({ monthKey: '2026-12' })).toHaveLength(20);
  });

  it.each(['farmácia', 'farmacia', 'FARMACIA SAO', ' joao '])('a busca por %j ignora acentos, maiusculas e espacos', async search => {
    const { transactions } = await withMany();
    expect(transactions.listTransactions({ search }).items.map(t => t.id)).toEqual(['tx-0']);
  });
});

describe('item apagado em outro aparelho', () => {
  const gone = { status: 404, body: { title: 'Este item não existe mais. Atualize a página.', code: 'not_found' } };

  it('excluir de novo so o tira da tela', async () => {
    const { storage, transactions } = await signedIn();
    answer('DELETE', '/transactions/tx-1', gone);
    await transactions.deleteTransaction('tx-1');
    expect(storage.getTransactions()).toEqual([]);
  });

  it('editar avisa a pessoa', async () => {
    const { transactions } = await signedIn();
    answer('PUT', '/transactions/tx-1', gone);
    await expect(transactions.updateTransaction('tx-1', { amount: 5 })).rejects.toThrow('não existe mais');
  });
});
