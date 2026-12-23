import { expect, it } from 'vitest';
import { parseAmount, toAmountInput } from './format';

it.each([
  ['1234,56', 1234.56],
  ['1.234,56', 1234.56],
  ['1234.56', 1234.56],
  ['1.234', 1234],
  ['1.234.567', 1234567],
  ['10.5', 10.5],
  ['R$ 50', 50],
  [' 0,99 ', 0.99],
  ['7,', 7],
  ['0', 0]
])('le %j como as pessoas escrevem', (text, amount) => {
  expect(parseAmount(text)).toBe(amount);
});

it.each(['', 'abc', '-5', '1,2,3', '1,234.56', '1,234', '1.23.456', '12a', '1e9', ',', 'Infinity'])('recusa %j', text => {
  expect(parseAmount(text)).toBeNull();
});

it('o valor salvo volta igual ao abrir para editar', () => {
  for (const amount of [0.01, 19.9, 1234.5, 1000000]) expect(parseAmount(toAmountInput(amount))).toBe(amount);
});
