import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Small values kept on the phone, in the keychain (iOS) or the keystore (Android).
 *
 * - `get`/`set`/`remove` are for secrets (the refresh token). Never put a token, PIN or personal
 *   financial data in AsyncStorage, MMKV without a keystore key, a file or a log.
 * - `getSync`/`setSync` are for the few settings the first frame needs before anything can be awaited
 *   (language, light or dark). Keep them tiny.
 *
 * SecureStore has no web version. The web build is for development checks only: secrets go to
 * sessionStorage there (gone with the tab) and settings to localStorage.
 */
const web = Platform.OS === 'web';
const session = () => (globalThis as { sessionStorage?: Storage }).sessionStorage;
const local = () => (globalThis as { localStorage?: Storage }).localStorage;

export const storage = {
  get: (key: string): Promise<string | null> =>
    web ? Promise.resolve(session()?.getItem(key) ?? null) : SecureStore.getItemAsync(key),
  set: (key: string, value: string): Promise<void> =>
    web ? Promise.resolve(session()?.setItem(key, value)) : SecureStore.setItemAsync(key, value),
  remove: (key: string): Promise<void> =>
    web ? Promise.resolve(session()?.removeItem(key)) : SecureStore.deleteItemAsync(key),

  getSync(key: string): string | null {
    try {
      return web ? (local()?.getItem(key) ?? null) : SecureStore.getItem(key);
    } catch {
      return null;
    }
  },
  setSync(key: string, value: string | null): void {
    try {
      if (web) {
        if (value === null) local()?.removeItem(key);
        else local()?.setItem(key, value);
      } else if (value === null) {
        void SecureStore.deleteItemAsync(key);
      } else {
        SecureStore.setItem(key, value);
      }
    } catch {
      /* a locked keychain: the setting simply is not remembered this time */
    }
  },
};
