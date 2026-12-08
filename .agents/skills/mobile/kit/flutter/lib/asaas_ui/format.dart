// Same rules as the web kit (asaas-ui lib/format.ts) and the Expo kit:
// - Latin digits with thousands separators, at most two decimals;
// - every number wrapped in Unicode left-to-right isolates (U+2066 … U+2069), so its sign and separators
//   stay attached inside Arabic text;
// - the real minus sign (U+2212): a hyphen-minus is a "European separator" in bidi, and right-to-left
//   runs drew it after the digits ("246-"); the minus sign stays in front.
// No package:intl: the few rules the kit needs are written out here.

import 'language.dart';

/// Times and days are shown in this zone whatever the phone's zone. Sana'a is UTC+3 with no daylight saving.
Duration asaasZoneOffset = const Duration(hours: 3);

const String _lri = '\u2066';
const String _pdi = '\u2069';
const String _minus = '\u2212';

String _isolate(String text) => '$_lri$text$_pdi';

/// "1234567" → "1,234,567".
String _group(String digits) {
  final out = StringBuffer();
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) out.write(',');
    out.write(digits[i]);
  }
  return out.toString();
}

/// The absolute value with separators and at most two decimals (trailing zeros dropped), and whether it
/// is still non-zero after rounding.
(String, bool) _magnitude(num value) {
  if (value is int) {
    final digits = value.abs().toString();
    return (_group(digits), value != 0);
  }
  if (value.isNaN) return ('—', false);
  if (value.isInfinite) return ('∞', true);
  final fixed = value.abs().toStringAsFixed(2);
  // Beyond 1e21: no amount of money gets here.
  if (fixed.contains('e')) return (fixed, true);
  final dot = fixed.indexOf('.');
  final whole = _group(fixed.substring(0, dot));
  final fraction = fixed.substring(dot + 1).replaceFirst(RegExp(r'0+$'), '');
  final nonZero = fixed.replaceAll(RegExp(r'[0.]'), '').isNotEmpty;
  return (fraction.isEmpty ? whole : '$whole.$fraction', nonZero);
}

/// `1234.5` → "1,234.5", `-246` → "−246".
String formatNumber(num value) {
  final (text, nonZero) = _magnitude(value);
  return _isolate(value < 0 && nonZero ? '$_minus$text' : text);
}

/// `1250` → "1,250 ر.ي" (Arabic) or "1,250 YER" (English): the currency after the number.
/// The currency is the kit word [AsaasKitText.currency] (an Arabic symbol inside English text would turn the
/// line right to left); an app in another currency rewords it with `setKitText`.
String formatMoney(num value, {AsaasLang lang = AsaasLang.ar}) =>
    '${formatNumber(value)} ${kitTextIn(lang, AsaasKitText.currency)}';

/// Which way money moves, for [formatSigned].
enum AsaasFlow { incoming, outgoing }

/// `+1,250` for money coming in, `−1,250` (U+2212) for money going out, `0` with no sign.
/// The direction decides the sign, not the sign of [value].
String formatSigned(num value, AsaasFlow direction) {
  final (text, nonZero) = _magnitude(value);
  if (!nonZero) return _isolate('0');
  return _isolate('${direction == AsaasFlow.incoming ? '+' : _minus}$text');
}

/// Turns Arabic-Indic (٠-٩) and Persian (۰-۹) digits into 0-9: many phones type them by default.
String latinDigits(String value) =>
    value.replaceAllMapped(RegExp('[\u0660-\u0669\u06F0-\u06F9]'), (m) {
      final code = m[0]!.codeUnitAt(0);
      return String.fromCharCode(
        0x30 + code - (code >= 0x06F0 ? 0x06F0 : 0x0660),
      );
    });

/// "أيوب" from "أيوب عبدالله الحطامي": greetings use the first name only.
String firstName(String name) {
  final trimmed = name.trim();
  if (trimmed.isEmpty) return '';
  return trimmed.split(RegExp(r'\s+')).first;
}

const List<String> _monthsAr = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const List<String> _monthsEn = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/// The wall clock in [asaasZoneOffset], as a UTC [DateTime] whose fields read that clock.
DateTime _local(DateTime time) => time.toUtc().add(asaasZoneOffset);

String _pad(int n) => n.toString().padLeft(2, '0');

/// "3:05 م" (or "3:05 PM" in English), in [asaasZoneOffset] whatever the phone's zone.
String formatTime(DateTime time, {AsaasLang lang = AsaasLang.ar}) {
  final d = _local(time);
  final hour = d.hour % 12 == 0 ? 12 : d.hour % 12;
  final morning = d.hour < 12;
  final suffix = lang == AsaasLang.en
      ? (morning ? 'AM' : 'PM')
      : (morning ? 'ص' : 'م');
  return '$hour:${_pad(d.minute)} $suffix';
}

/// "7 ديسمبر" (or "7 December"), with the year only when it is not the current year, in [asaasZoneOffset].
/// [now] is for tests.
String formatDay(
  DateTime time, {
  AsaasLang lang = AsaasLang.ar,
  DateTime? now,
}) {
  final d = _local(time);
  final months = lang == AsaasLang.en ? _monthsEn : _monthsAr;
  final day = '${d.day} ${months[d.month - 1]}';
  final thisYear = _local(now ?? DateTime.now()).year;
  return d.year == thisYear ? day : '$day ${d.year}';
}
