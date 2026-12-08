import { kitLang } from './i18n';

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
/** Dates and compact numbers follow the page language; Arabic keeps Latin digits like the rest of the interface. */
const locale = () => (kitLang() === 'en' ? 'en-GB' : 'ar-YE-u-nu-latn');

/** Change for a site that is not in Yemeni rials. */
export const CURRENCY = 'ر.ي';

// Numbers are wrapped in Unicode LTR isolates so signs stay attached inside RTL text.
const isolate = (text: string) => `⁦${text}⁩`;

// A hyphen-minus is a "European separator" in bidi, and Thmanyah's RTL runs drew it after the digits ("246-");
// the real minus sign (U+2212) stays in front.
export const formatNumber = (value: number) => isolate(number.format(value).replace('-', '−'));
export const formatSigned = (value: number, direction: 'in' | 'out') =>
  value === 0 ? isolate('0') : isolate(`${direction === 'in' ? '+' : '−'}${number.format(Math.abs(value))}`);

/** "أيوب" from "أيوب عبدالله الحطامي": greetings use the first name only. */
export const firstName = (displayName: string) => displayName.trim().split(/\s+/)[0] ?? '';
export const formatMoney = (value: number) => `${formatNumber(value)} ${CURRENCY}`;
export const formatCompact = (value: number) =>
  new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(value);

const utc = (period: string) => new Date(`${period}-01T00:00:00Z`);
export const formatPeriod = (period: string) =>
  new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utc(period));
export const formatMonthShort = (period: string) =>
  new Intl.DateTimeFormat(locale(), { month: 'short', timeZone: 'UTC' }).format(utc(period));

/** Accepts "YYYY-MM-DD" (read as that calendar day) or a full ISO timestamp (shown in the viewer's time zone). */
export const formatDate = (date: string) =>
  new Intl.DateTimeFormat(locale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(date.length === 10 ? { timeZone: 'UTC' } : {}),
  }).format(new Date(date.length === 10 ? `${date}T00:00:00Z` : date));
export const formatDateTime = (date: string) =>
  new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(date));

/** First letters of the first two names; a zero-width non-joiner keeps Arabic letters apart. */
export function initials(name: string): string {
  // Skip the definite article so "الأمل" contributes "أ", not "ا".
  const [first = '', second = ''] = name
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/^ال(?=..)/, ''));
  return [first[0], second[0]].filter(Boolean).join('‌');
}
