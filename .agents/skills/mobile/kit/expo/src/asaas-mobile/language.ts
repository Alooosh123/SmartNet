import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import { I18nManager, Platform } from 'react-native';
import { storage } from './storage';

/**
 * The app's language, fixed for the life of the JavaScript bundle.
 *
 * React Native lays a whole app out right to left or left to right from the first frame, and only a
 * restart changes it. So the language is read once at start-up (the saved choice, else the phone's
 * language when the app offers it, else Arabic), and changing it saves the choice and restarts the
 * JavaScript. An Arabic-only app needs none of this at run time: `forcesRTL` in app.json does it.
 */
export type Language = 'ar' | 'en';

const KEY = 'asaas.language';
const DIRECTION_TRIED = 'asaas.directionTried';

let offered: readonly Language[] = ['ar'];
let current: Language | null = null;

/** Call once, at the top of the root layout module, before anything is drawn. */
export function setupLanguage({ languages }: { languages: readonly Language[] }) {
  if (!languages.length) throw new Error('setupLanguage needs at least one language');
  offered = languages;
  current = null;
}

export function getLanguage(): Language {
  if (current) return current;
  const saved = storage.getSync(KEY) as Language | null;
  const phone = getLocales()[0]?.languageCode as Language | undefined;
  current = [saved, phone].find((code): code is Language => !!code && offered.includes(code)) ?? offered[0] ?? 'ar';
  return current;
}

export const isRTL = () => getLanguage() === 'ar';
export const languages = () => offered;

/**
 * Makes the phone's layout direction match the app's language. Returns true when a restart is on its
 * way, so the caller draws nothing. It tries once per direction: if the system does not follow, the
 * layout corrects itself the next time the app opens instead of restarting in a loop.
 */
export function matchLayoutDirection(): boolean {
  const rtl = isRTL();
  if (Platform.OS === 'web') {
    const root = (globalThis as { document?: { documentElement: { dir: string; lang: string } } }).document?.documentElement;
    if (root) {
      root.dir = rtl ? 'rtl' : 'ltr';
      root.lang = getLanguage();
    }
    return false;
  }
  if (I18nManager.isRTL === rtl) {
    storage.setSync(DIRECTION_TRIED, null);
    return false;
  }
  const wanted = rtl ? 'rtl' : 'ltr';
  if (storage.getSync(DIRECTION_TRIED) === wanted) return false;
  storage.setSync(DIRECTION_TRIED, wanted);
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  reloadAppAsync('layout direction').catch(() => undefined);
  return true;
}

/** Saves the choice and restarts the JavaScript so text, digits and direction all change together. */
export async function setLanguage(next: Language): Promise<void> {
  if (next === getLanguage() || !offered.includes(next)) return;
  storage.setSync(KEY, next);
  if (Platform.OS === 'web') {
    (globalThis as { location?: { reload: () => void } }).location?.reload();
    return;
  }
  I18nManager.allowRTL(next === 'ar');
  I18nManager.forceRTL(next === 'ar');
  await reloadAppAsync('language changed');
}
