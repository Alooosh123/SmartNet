import { keychain } from './mocks';
import { firstName, formatDay, formatMoney, formatNumber, formatSigned, formatTime, latinDigits, setupLanguage } from '@/asaas-mobile';

const LRI = '\u2066';
const PDI = '\u2069';

beforeEach(() => {
  keychain.clear();
  setupLanguage({ languages: ['ar', 'en'] });
});

test('numbers are Latin, grouped and isolated, with the real minus sign', () => {
  expect(formatNumber(1250000)).toBe(`${LRI}1,250,000${PDI}`);
  expect(formatNumber(-3500.256)).toBe(`${LRI}\u22123,500.26${PDI}`);
  expect(formatMoney(150000)).toBe(`${LRI}150,000${PDI} ر.ي`);
});

test('signed amounts follow the direction, like the web kit', () => {
  expect(formatSigned(45000, 'in')).toBe(`${LRI}+45,000${PDI}`);
  expect(formatSigned(-12500, 'out')).toBe(`${LRI}\u221212,500${PDI}`);
  expect(formatSigned(0, 'out')).toBe(`${LRI}0${PDI}`);
});

test('typed Arabic-Indic and Persian digits become Latin', () => {
  expect(latinDigits('٧٧١٠٠٠٠٠١')).toBe('771000001');
  expect(latinDigits('۱۲۳ ر.ي')).toBe('123 ر.ي');
});

test('times are shown in UTC+3 whatever the phone zone', () => {
  expect(formatTime('2026-12-07T12:05:00Z')).toBe(`${LRI}3:05${PDI} م`);
  expect(formatTime('2026-12-07T21:30:00Z')).toBe(`${LRI}12:30${PDI} ص`);
  expect(formatDay('2026-12-07T22:00:00Z', Date.parse('2026-12-01T00:00:00Z'))).toBe('8 ديسمبر');
  expect(formatDay('2025-03-01', Date.parse('2026-12-01T00:00:00Z'))).toBe('1 مارس 2025');
});

test('English words when the app runs in English', () => {
  keychain.set('asaas.language', 'en');
  setupLanguage({ languages: ['ar', 'en'] });
  expect(formatTime('2026-12-07T12:05:00Z')).toBe(`${LRI}3:05${PDI} PM`);
  expect(formatDay('2026-12-07T09:00:00Z', Date.parse('2026-12-01T00:00:00Z'))).toBe('7 Dec');
  expect(formatMoney(150000)).toBe(`${LRI}150,000${PDI} YER`);
});

test('first name for greetings', () => {
  expect(firstName('  سارة أحمد الحكيمي ')).toBe('سارة');
  expect(firstName('')).toBe('');
});
