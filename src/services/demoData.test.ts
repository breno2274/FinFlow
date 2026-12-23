import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createDemoData } from './demoData';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it.each(['2027-01-01', '2026-12-23', '2028-02-29'])('em %s os exemplos ficam em volta do mes atual', day => {
  vi.setSystemTime(new Date(`${day}T12:00:00`));
  const { transactions, budgets, goals } = createDemoData();
  const month = day.slice(0, 7);

  expect(transactions.filter(t => t.date.startsWith(month))).toHaveLength(9);
  expect(transactions.every(t => t.date <= day)).toBe(true);
  expect(new Set(transactions.map(t => t.date.slice(0, 7))).size).toBe(6);
  expect(budgets.every(b => b.monthKey === month)).toBe(true);
  expect(goals.every(g => g.targetDate > day)).toBe(true);
});
