import { describe, expect, it } from 'vitest';
import { buildBackup, parseBackup } from './backup';
import { createDemoData } from './demoData';
import { UserError } from './errors';

const category = { id: 'c1', name: 'Casa', type: 'despesa', color: '#112233' };
const transaction = { id: 't1', description: 'Aluguel', amount: 100, type: 'despesa', categoryId: 'c1', date: '2026-10-05' };
const file = (parts: object) => JSON.stringify({ categories: [category], transactions: [transaction], ...parts });

describe('backup', () => {
  it('volta igual ao que foi exportado', () => {
    const data = createDemoData();
    const restored = parseBackup(buildBackup(data));

    expect(restored.transactions.map(({ id: _id, ...t }) => t)).toEqual(data.transactions.map(({ id: _id, ...t }) => t));
    expect(restored.categories).toEqual(data.categories);
    expect(restored.budgets).toHaveLength(4);
    expect(restored.goals).toHaveLength(2);
  });

  it('nao leva o e-mail da conta no arquivo', () => {
    const data = createDemoData();
    data.profile.email = 'ana@exemplo.com';
    expect(buildBackup(data)).not.toContain('ana@exemplo.com');
  });

  it.each([
    ['texto solto', 'isto nao e json'],
    ['nulo', 'null'],
    ['lista', '[]'],
    ['sem listas', '{}'],
    ['lista com lixo', '{"categories":[1],"transactions":[]}'],
    ['valor negativo', file({ transactions: [{ ...transaction, amount: -5 }] })],
    ['valor infinito', '{"categories":[],"transactions":[{"type":"despesa","date":"2026-10-05","amount":1e999}]}'],
    ['data impossivel', file({ transactions: [{ ...transaction, date: '2026-13-45' }] })],
    ['tipo desconhecido', file({ transactions: [{ ...transaction, type: 'outro' }] })]
  ])('recusa arquivo com %s', (_name, json) => {
    expect(() => parseBackup(json)).toThrow(UserError);
  });

  it('conserta arquivos de versoes antigas', () => {
    const data = parseBackup(file({
      categories: [category, { ...category, id: 'c2', name: 'CASA', color: '#abc' }, { ...category, id: 'c3', name: 'Lazer', color: 'azul' }],
      transactions: [
        { ...transaction, categoryId: 'c2' },
        { ...transaction, categoryId: 'apagada' },
        { ...transaction, type: 'receita' }
      ],
      budgets: [
        { categoryId: 'c1', limitAmount: 10, monthKey: '2026-10' },
        { categoryId: 'c2', limitAmount: 20, monthKey: '2026-10' },
        { categoryId: 'apagada', limitAmount: 30, monthKey: '2026-10' }
      ]
    }));

    expect(data.categories.map(c => `${c.name}/${c.type}`)).toEqual([
      'Casa/despesa', 'Lazer/despesa', 'Sem categoria/despesa', 'Sem categoria/receita'
    ]);
    expect(data.categories[1].color).toBe('#76B8B2');
    expect(data.transactions[0].categoryId).toBe('c1');
    expect(data.budgets.map(b => b.limitAmount)).toEqual([20]);
  });

  it('limpa caracteres invisiveis e corta textos longos', () => {
    const [saved] = parseBackup(file({
      transactions: [{ ...transaction, description: `a\u0000b${'x'.repeat(500)}`, notes: 'um\ndois\u0007' }]
    })).transactions;

    expect(saved.description).toHaveLength(120);
    expect(saved.description.startsWith('a b')).toBe(true);
    expect(saved.notes).toBe('um\ndois');
  });
});
