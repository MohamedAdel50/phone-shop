import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount, formatAmount, formatEGP, lineTotal, sumAmounts, toLatinDigits } from '../assets/money.js';

test('parses whole pounds', () => {
  assert.equal(parseAmount('12'), 1200);
  assert.equal(parseAmount('0'), 0);
  assert.equal(parseAmount('1'), 100);
});

test('parses one and two decimals', () => {
  assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount('12.50'), 1250);
  assert.equal(parseAmount('12.05'), 1205);
  assert.equal(parseAmount('0.01'), 1);
});

test('rounds a third decimal to the nearest piastre', () => {
  assert.equal(parseAmount('19.999'), 2000);
  assert.equal(parseAmount('1.005'), 101);
  assert.equal(parseAmount('1.004'), 100);
});

test('accepts thousands separators and spaces', () => {
  assert.equal(parseAmount('1,234.50'), 123450);
  assert.equal(parseAmount(' 2 500 '), 250000);
  assert.equal(parseAmount('1,234,567.89'), 123456789);
});

test('accepts Arabic-Indic digits', () => {
  assert.equal(parseAmount('١٢.٥'), 1250);
  assert.equal(parseAmount('٤٥٠٠'), 450000);
  assert.equal(toLatinDigits('١٢٣'), '123');
});

test('accepts a currency suffix', () => {
  assert.equal(parseAmount('300 ج.م'), 30000);
  assert.equal(parseAmount('300جنيه'), 30000);
  assert.equal(parseAmount('300 EGP'), 30000);
});

test('rejects junk instead of guessing', () => {
  for (const bad of ['', '   ', 'abc', '12abc', '.', '-', '1.2.3', null, undefined, {}]) {
    assert.throws(() => parseAmount(bad), /مبلغ غير صالح/, `should reject ${String(bad)}`);
  }
});

test('formats piastres with two decimals and grouping', () => {
  assert.equal(formatAmount(0), '0.00');
  assert.equal(formatAmount(5), '0.05');
  assert.equal(formatAmount(50), '0.50');
  assert.equal(formatAmount(1250), '12.50');
  assert.equal(formatAmount(123450), '1,234.50');
  assert.equal(formatAmount(100000000), '1,000,000.00');
  assert.equal(formatEGP(123450), '1,234.50 ج.م');
});

test('format and parse survive a round trip', () => {
  for (const piastres of [0, 1, 99, 100, 12345, 999999, 100000000]) {
    assert.equal(parseAmount(formatAmount(piastres)), piastres);
  }
});

test('line totals stay exact where floats would drift', () => {
  assert.equal(lineTotal(1999, 3), 5997);
  assert.equal(lineTotal(parseAmount('0.1'), 3), 30);
  assert.equal(parseAmount('0.1') + parseAmount('0.2'), parseAmount('0.3'));
  assert.equal(lineTotal(parseAmount('1234.50'), 3), parseAmount('3703.50'));
});

test('lineTotal rejects non integers', () => {
  assert.throws(() => lineTotal(12.5, 2), /غير صالحة/);
});

test('sums amounts', () => {
  assert.equal(sumAmounts([100, 250, 1]), 351);
  assert.equal(sumAmounts([]), 0);
});
