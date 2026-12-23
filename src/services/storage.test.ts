// Site inteiro sem as telas: demonstracao, conta e troca entre as duas

import { beforeEach, describe, expect, it, vi } from 'vitest';

type Reply = { status: number; body?: unknown } | Error;

const saved = new Map<string, string>();
let replies: Array<(method: string, path: string, body: unknown) => Reply | undefined>;
let requests: string[];

const accountData = {
  profile: { name: 'Ana', email: 'ana@exemplo.com', theme: 'light' },
  categories: [{ id: 'cat-1', name: 'Casa', type: 'despesa', color: '#112233' }],
  transactions: [{ id: 'tx-1', description: 'Segredo', amountCents: 1990, type: 'despesa', categoryId: 'cat-1', date: '2026-12-23', notes: null }],
  budgets: [],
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

describe('demonstracao', () => {
  it('abre com exemplos e nunca fala com o servidor', async () => {
    const { session, storage, transactions, goals } = await load();
    await session.resumeSession();
    await transactions.createTransaction({ description: 'Meu gasto', amount: 10, type: 'despesa', categoryId: 'cat-desp-1', date: '2026-12-01' });
    await goals.addGoalContribution('goal-1', 0.1);

    expect(session.getSession()).toMatchObject({ status: 'open', mode: 'demo' });
    expect(storage.getGoals()[0].currentAmount).toBe(3000.1);
    expect(requests).toEqual([]);
  });

  it('lembra das mudancas na visita seguinte', async () => {
    const first = await load();
    first.session.openDemo();
    await first.transactions.createTransaction({ description: 'Meu gasto', amount: 10, type: 'despesa', categoryId: 'cat-desp-1', date: '2026-12-01' });

    const second = await load();
    await second.session.resumeSession();
    expect(second.storage.getTransactions().map(t => t.description)).toContain('Meu gasto');
  });

  it('refaz exemplos intocados quando o mes vira, mas respeita os alterados', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T12:00:00') });
    try {
      (await load()).session.openDemo();
      vi.setSystemTime(new Date('2027-01-10T12:00:00'));
      const next = await load();
      next.session.openDemo();
      expect(next.budgets.listBudgets('2027-01')).toHaveLength(4);

      await next.budgets.deleteBudget('bg-1');
      vi.setSystemTime(new Date('2027-02-10T12:00:00'));
      const later = await load();
      later.session.openDemo();
      expect(later.budgets.listBudgets('2027-01')).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('segue as mesmas regras do servidor', async () => {
    const { session, storage, budgets, categories } = await load();
    session.openDemo();
    const [budget] = storage.getBudgets();

    await expect(budgets.createBudget({ categoryId: budget.categoryId, limitAmount: 1, monthKey: budget.monthKey })).rejects.toThrow('Já existe um orçamento');
    await expect(categories.createCategory({ name: ' MORADIA', type: 'despesa', color: '#000000' })).rejects.toThrow('Já existe uma categoria');
    await expect(categories.deleteCategory('cat-desp-1')).rejects.toThrow('tem movimentações');
    await expect(categories.updateCategory('cat-desp-1', { name: 'Moradia', type: 'receita', color: '#000000' })).rejects.toThrow('tipo dela não pode mudar');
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
    expect(storage.getData()).toMatchObject({ profile: { name: '' }, transactions: [], categories: [] });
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
    expect(session.getSession()).toMatchObject({ status: 'closed', notice: expect.stringContaining('sessão terminou') });
    expect(storage.getTransactions()).toEqual([]);
  });

  it('erro inesperado do servidor nao mostra detalhes', async () => {
    const { session } = await load();
    replies.push(() => ({ status: 500, body: { stack: 'at Finflow.Api' } }));
    await expect(session.signIn('ana@exemplo.com', 'x')).rejects.toThrow('Não foi possível falar com o servidor');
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
    expect(session.getSession()).toMatchObject({ status: 'open', mode: 'account' });
  });

  it('leva a demonstracao para a conta nova quando a pessoa pede', async () => {
    const { session, transactions } = await load();
    session.openDemo();
    await transactions.createTransaction({ description: 'Meu gasto', amount: 10.01, type: 'despesa', categoryId: 'cat-desp-1', date: '2026-12-01' });
    let sent = '';
    replies.push((_method, path, body) => {
      if (path === '/data/import') sent = String(body);
      return path === '/account/register' || path === '/data/import' ? { status: 200, body: accountData } : undefined;
    });
    await session.signUp({ name: 'Ana', email: 'ana@exemplo.com', password: 'uma frase longa', theme: 'light', bringDemo: true });

    expect(JSON.parse(sent).transactions).toContainEqual({
      description: 'Meu gasto', amountCents: 1001, type: 'despesa', categoryId: 'cat-desp-1', date: '2026-12-01', notes: null
    });
    expect(saved.has('finflow_demo')).toBe(false);
  });
});
