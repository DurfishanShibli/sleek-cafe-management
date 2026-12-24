import { nextStationCode } from './sessions';

test('suggests the next station name', () => {
  expect(nextStationCode(['PS5-01', 'PS5-02', 'PS5-04'])).toBe('PS5-05');
  expect(nextStationCode(['PS5-09'])).toBe('PS5-10');
  expect(nextStationCode(['PS5-04', 'VR-7'])).toBe('VR-8');
  expect(nextStationCode(['LOUNGE'])).toBe('PS5-01');
  expect(nextStationCode([])).toBe('PS5-01');
});
