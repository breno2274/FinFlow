import { expect, it } from 'vitest';
import { Transaction } from '../types';
import { buildTransactionsCSV } from './csv';

const transaction: Transaction = {
  id: 't', description: 'Mercado', amount: 1234.5, type: 'despesa', categoryId: 'c', date: '2026-12-23'
};

it('monta uma linha que o Excel em portugues entende', () => {
  const csv = buildTransactionsCSV([transaction], [{ id: 'c', name: 'Casa', type: 'despesa', color: '#000000' }]);
  expect(csv.split('\r\n')[1]).toBe('"23/12/2026";"Mercado";"Casa";"Despesa";"1234,50";""');
});

it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\tx'])('nao deixa %j virar formula', text => {
  const csv = buildTransactionsCSV(
    [{ ...transaction, description: text, notes: text }],
    [{ id: 'c', name: text, type: 'despesa', color: '#000000' }]
  );
  expect(csv.split(`"'${text}"`)).toHaveLength(4);
});

it('mantem aspas e ponto e virgula dentro da celula', () => {
  const csv = buildTransactionsCSV([{ ...transaction, description: 'a";"b' }], []);
  expect(csv).toContain('"a"";""b"');
});
