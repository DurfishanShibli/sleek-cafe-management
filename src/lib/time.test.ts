import { elapsedMs, formatDuration } from './time';

const start = '2026-12-24T10:00:00.000Z';

test('formats as HH:MM:SS', () => {
  expect(formatDuration(0)).toBe('00:00:00');
  expect(formatDuration(59_999)).toBe('00:00:59');
  expect(formatDuration(3_661_000)).toBe('01:01:01');
  expect(formatDuration(100 * 3_600_000)).toBe('100:00:00');
});

test('measures up to now or up to the end time', () => {
  expect(elapsedMs(start, Date.parse(start) + 5_000)).toBe(5_000);
  expect(elapsedMs(start, '2026-12-24T11:30:00+00:00')).toBe(5_400_000);
});

test('never goes negative when the phone clock is behind', () => {
  expect(elapsedMs(start, Date.parse(start) - 3_000)).toBe(0);
});
