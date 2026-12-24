import { costFor, formatMoney, formatRate } from './money';

const MINUTE = 60_000;

test('charges by time played, to the nearest rupee', () => {
  expect(costFor(60 * MINUTE, 120)).toBe(120);
  expect(costFor(90 * MINUTE, 120)).toBe(180);
  expect(costFor(20 * MINUTE, 100)).toBe(33);
  expect(costFor(0, 120)).toBe(0);
  expect(costFor(5 * 60 * MINUTE, 0)).toBe(0);
});

test('shows rupees with Indian grouping', () => {
  expect(formatMoney(100000)).toBe('₹1,00,000');
  expect(formatRate(120)).toBe('₹120/hour');
  expect(formatRate(0)).toBe('No charge');
});
