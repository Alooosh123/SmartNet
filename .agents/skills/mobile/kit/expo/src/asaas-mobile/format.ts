import { kitText } from './i18n';
import { getLanguage } from './language';

/**
 * Numbers, money and times, by the same rules as the web kit: Latin digits with thousands separators,
 * wrapped in left-to-right isolates so a sign or a currency stays where it belongs inside Arabic text,
 * and the real minus sign (U+2212), which bidi keeps in front of the number.
 */
/** Times are shown in this zone whatever the phone's own (Sana'a and Riyadh are UTC+3 all year). */
export const ZONE_HOURS = 3;

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const isolate = (text: string) => `\u2066${text}\u2069`;

export const formatNumber = (value: number) => isolate(grouped.format(value).replace('-', '\u2212'));
/**
 * "150,000 ر.ي" in Arabic, "150,000 YER" in English: an Arabic symbol inside English text would turn
 * that line right to left. Another currency: `setKitText('ar', { currency: 'ر.س' })` and `('en', { currency: 'SAR' })`.
 */
export const formatMoney = (value: number) => `${formatNumber(value)} ${kitText('currency')}`;
/** Money in or out, always signed: "+1,500" or "−1,500" (the web kit's signature). */
export const formatSigned = (value: number, direction: 'in' | 'out') =>
  value === 0 ? isolate('0') : isolate(`${direction === 'in' ? '+' : '\u2212'}${grouped.format(Math.abs(value))}`);

/** "سارة" from "سارة أحمد الحكيمي": greetings use the first name only. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

/** Many phones type Arabic-Indic (٠-٩) or Persian (۰-۹) digits by default: read them as Latin before parsing. */
export const latinDigits = (value: string) =>
  value.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

const MONTHS = {
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** The wall clock in the app's zone, read through the UTC getters. */
const zoned = (when: string | number | Date) => new Date(new Date(when).getTime() + ZONE_HOURS * 3600_000);
const pad = (n: number) => String(n).padStart(2, '0');

/** "3:05 م" / "3:05 PM" */
export function formatTime(when: string | number | Date): string {
  const d = zoned(when);
  const h = d.getUTCHours();
  return `${isolate(`${h % 12 || 12}:${pad(d.getUTCMinutes())}`)} ${kitText(h < 12 ? 'am' : 'pm')}`;
}

/** "7 ديسمبر" / "7 Dec", with the year only when it is not this year. */
export function formatDay(when: string | number | Date, now: number = Date.now()): string {
  const d = zoned(when);
  const lang = getLanguage();
  const year = d.getUTCFullYear() !== zoned(now).getUTCFullYear() ? ` ${d.getUTCFullYear()}` : '';
  return `${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]}${year}`;
}
