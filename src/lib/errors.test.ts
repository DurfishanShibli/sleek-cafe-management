import { messageFor } from './errors';

test('explains errors raised by the database', () => {
  expect(messageFor({ code: '23505', message: 'STATION_OCCUPIED' })).toMatch(/already in use/);
  expect(messageFor({ code: 'P0002', message: 'STATION_NOT_FOUND' })).toMatch(/one of our stations/);
});

test('recognises connection problems on web and native', () => {
  expect(messageFor(new TypeError('Network request failed'))).toMatch(/connection/);
  expect(messageFor({ message: 'TypeError: Failed to fetch' })).toMatch(/connection/);
});

test('never shows raw technical text', () => {
  expect(messageFor({ message: 'relation "x" does not exist' })).toBe(
    'Something went wrong. Please try again.',
  );
  expect(messageFor(undefined)).toBe('Something went wrong. Please try again.');
});
