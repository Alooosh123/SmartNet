import { I18nManager } from 'react-native';
import { keychain, phone, reloadAppAsync } from './mocks';
import { defineWords, getLanguage, kitText, matchLayoutDirection, setKitText, setLanguage, setupLanguage } from '@/asaas-mobile';

beforeEach(() => {
  keychain.clear();
  phone.languageCode = 'ar';
  reloadAppAsync.mockClear();
});

test('an Arabic-only app stays Arabic on an English phone', () => {
  phone.languageCode = 'en';
  setupLanguage({ languages: ['ar'] });
  expect(getLanguage()).toBe('ar');
});

test('a bilingual app follows the phone until a choice is saved', () => {
  phone.languageCode = 'en';
  setupLanguage({ languages: ['ar', 'en'] });
  expect(getLanguage()).toBe('en');
  keychain.set('asaas.language', 'ar');
  setupLanguage({ languages: ['ar', 'en'] });
  expect(getLanguage()).toBe('ar');
});

test('changing the language saves it, flips the direction and restarts', async () => {
  setupLanguage({ languages: ['ar', 'en'] });
  const force = jest.spyOn(I18nManager, 'forceRTL');
  await setLanguage('en');
  expect(keychain.get('asaas.language')).toBe('en');
  expect(force).toHaveBeenCalledWith(false);
  expect(reloadAppAsync).toHaveBeenCalledTimes(1);
});

test('a mismatched direction restarts once, never in a loop', () => {
  setupLanguage({ languages: ['ar', 'en'] });
  Object.defineProperty(I18nManager, 'isRTL', { value: false, configurable: true });
  expect(matchLayoutDirection()).toBe(true);
  expect(matchLayoutDirection()).toBe(false);
  expect(reloadAppAsync).toHaveBeenCalledTimes(1);
  Object.defineProperty(I18nManager, 'isRTL', { value: true, configurable: true });
  expect(matchLayoutDirection()).toBe(false);
});

test('typed words: Arabic, English, placeholders, and kit rewording', () => {
  const t = defineWords({ ar: { hi: 'أهلاً يا {name}' }, en: { hi: 'Hi {name}' } });
  setupLanguage({ languages: ['ar', 'en'] });
  expect(t('hi', { name: 'سارة' })).toBe('أهلاً يا سارة');
  keychain.set('asaas.language', 'en');
  setupLanguage({ languages: ['ar', 'en'] });
  expect(t('hi', { name: 'Sara' })).toBe('Hi Sara');
  setKitText('en', { retry: 'Retry' });
  expect(kitText('retry')).toBe('Retry');
});
