import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { formatDate, getTodayISO } from './dates';

// Quase meia-noite: em horario universal ja e o dia seguinte
beforeEach(() => { vi.useFakeTimers({ now: new Date(2026, 11, 23, 23, 30) }); });
afterEach(() => { vi.useRealTimers(); });

it('hoje segue o relogio da pessoa', () => {
  expect(getTodayISO()).toBe('2026-12-23');
});

it.each([
  ['2026-12-23', 'Hoje'],
  ['2026-12-22', 'Ontem'],
  ['2026-11-05', '5 nov.'],
  ['2025-11-05', '05/11/2025'],
  ['2027-01-10', '10/01/2027']
])('%s aparece como %s nas transacoes recentes', (date, text) => {
  expect(formatDate(date, 'relative')).toBe(text);
});
