import { getLanguage, type Language } from './language';

/**
 * Words, in Arabic and English.
 *
 * `defineWords` makes a typed `t` for the app's own dictionary: every Arabic key must have its English
 * twin, so a missing translation fails the type check instead of showing a key on screen.
 *
 *   const t = defineWords({ ar: { save: 'حفظ', greet: 'أهلاً يا {name}' }, en: { save: 'Save', greet: 'Hi {name}' } });
 *   t('greet', { name: 'سارة' });
 *
 * Arabic-only apps pass `en: null` and `t` always answers in Arabic.
 */
export type Vars = Record<string, string | number>;

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : text;

export function defineWords<T extends Record<string, string>>(words: { ar: T; en: { [K in keyof T]: string } | null }) {
  return (key: keyof T & string, vars?: Vars): string => {
    const lang: Language = getLanguage();
    return fill((lang === 'en' && words.en ? words.en[key] : words.ar[key]) ?? String(key), vars);
  };
}

/** The kit's own words. Reword any of them for one app with `setKitText`. */
const kitWords = {
  ar: {
    close: 'إغلاق',
    cancel: 'إلغاء',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    loading: 'جارٍ التحميل',
    back: 'رجوع',
    retry: 'إعادة المحاولة',
    loadError: 'تعذر تحميل البيانات',
    unexpectedError: 'حدث خطأ غير متوقع',
    offline: 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
    statusPaid: 'مدفوع',
    statusPartial: 'جزئي',
    statusUnpaid: 'لم يدفع',
    am: 'ص',
    pm: 'م',
    currency: 'ر.ي',
  },
  en: {
    close: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving…',
    loading: 'Loading',
    back: 'Back',
    retry: 'Try again',
    loadError: 'Could not load the data',
    unexpectedError: 'Something went wrong',
    offline: 'Could not connect. Check the internet and try again',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    statusPaid: 'Paid',
    statusPartial: 'Partial',
    statusUnpaid: 'Unpaid',
    am: 'AM',
    pm: 'PM',
    currency: 'YER',
  },
};

export type KitWord = keyof typeof kitWords.ar;

export function setKitText(lang: Language, words: Partial<Record<KitWord, string>>) {
  Object.assign(kitWords[lang], words);
}

export const kitText = defineWords(kitWords);
