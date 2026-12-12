const test = require('node:test');
const assert = require('node:assert');
const { calculateFee, calculateTotal, exceedsDailyLimit, startOfToday } = require('../src/services/feeAndLimit');

test('fee = max(1%, 2)', () => {
  assert.strictEqual(calculateFee(100), 2);
  assert.strictEqual(calculateFee(200), 2);
  assert.strictEqual(calculateFee(1000), 10);
  assert.strictEqual(calculateFee(10.5), 2);
});
test('total = amount + fee', () => {
  assert.deepStrictEqual(calculateTotal(100), { fee: 2, total: 102 });
  assert.deepStrictEqual(calculateTotal(1000), { fee: 10, total: 1010 });
});
test('daily limit boundary', () => {
  assert.strictEqual(exceedsDailyLimit(4000, 1000), false);
  assert.strictEqual(exceedsDailyLimit(4000, 1000.01), true);
});
test('startOfToday is Dhaka midnight', () => {
  const d = startOfToday(new Date('2026-12-09T20:00:00Z'));
  assert.strictEqual(d.toISOString(), '2026-12-09T18:00:00.000Z');
});
