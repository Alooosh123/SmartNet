import 'package:asaas_mobile_kit/asaas_ui/asaas_ui.dart';
import 'package:flutter_test/flutter_test.dart';

const lri = '\u2066';
const pdi = '\u2069';
const minus = '\u2212';

String iso(String text) => '$lri$text$pdi';

void main() {
  group('formatNumber', () {
    test('Latin digits with thousands separators, wrapped in LTR isolates', () {
      expect(formatNumber(1234567), iso('1,234,567'));
      expect(formatNumber(999), iso('999'));
      expect(formatNumber(1000), iso('1,000'));
      expect(formatNumber(0), iso('0'));
    });

    test('at most two decimals, trailing zeros dropped', () {
      expect(formatNumber(1234.5), iso('1,234.5'));
      expect(formatNumber(1.239), iso('1.24'));
      expect(formatNumber(3.0), iso('3'));
      expect(formatNumber(0.125), iso('0.13'));
    });

    test('negatives use the real minus sign (U+2212), never a hyphen', () {
      expect(formatNumber(-246), iso('${minus}246'));
      expect(formatNumber(-1234.5), iso('${minus}1,234.5'));
      expect(formatNumber(-1234.5), isNot(contains('-')));
      // Rounds to zero: no sign.
      expect(formatNumber(-0.001), iso('0'));
    });
  });

  group('formatMoney', () {
    tearDown(resetKitText);

    test('puts the currency of the language after the number', () {
      expect(formatMoney(1250), '${iso('1,250')} ر.ي');
      expect(formatMoney(-75.5), '${iso('${minus}75.5')} ر.ي');
      expect(formatMoney(1250, lang: AsaasLang.en), '${iso('1,250')} YER');
    });

    test('the currency is a kit word an app can change', () {
      setKitText(AsaasLang.en, {AsaasKitText.currency: 'SAR'});
      expect(formatMoney(10, lang: AsaasLang.en), '${iso('10')} SAR');
    });
  });

  group('formatSigned', () {
    test('the direction decides the sign', () {
      expect(formatSigned(25000, AsaasFlow.incoming), iso('+25,000'));
      expect(formatSigned(4800.5, AsaasFlow.outgoing), iso('${minus}4,800.5'));
      expect(formatSigned(-5, AsaasFlow.incoming), iso('+5'));
      expect(formatSigned(5, AsaasFlow.outgoing), isNot(contains('-')));
    });

    test('zero has no sign', () {
      expect(formatSigned(0, AsaasFlow.incoming), iso('0'));
      expect(formatSigned(0, AsaasFlow.outgoing), iso('0'));
    });
  });

  test('latinDigits turns Arabic-Indic and Persian digits into 0-9', () {
    expect(latinDigits('٠١٢٣٤٥٦٧٨٩'), '0123456789');
    expect(latinDigits('۰۱۲۳۴۵۶۷۸۹'), '0123456789');
    expect(latinDigits('رقم ٧٧١ و 12'), 'رقم 771 و 12');
  });

  test('firstName keeps the first word', () {
    expect(firstName('  أيوب عبدالله الحطامي '), 'أيوب');
    expect(firstName('Sara'), 'Sara');
    expect(firstName(''), '');
    expect(firstName('   '), '');
  });

  group('times and days in UTC+3, whatever the phone zone', () {
    tearDown(() => asaasZoneOffset = const Duration(hours: 3));

    test('formatTime', () {
      expect(formatTime(DateTime.utc(2026, 12, 7, 12, 5)), '3:05 م');
      expect(formatTime(DateTime.utc(2026, 12, 7, 21)), '12:00 ص');
      expect(formatTime(DateTime.utc(2026, 12, 7, 6, 30)), '9:30 ص');
      expect(formatTime(DateTime.utc(2026, 12, 7, 9)), '12:00 م');
      expect(
        formatTime(DateTime.utc(2026, 12, 7, 12, 5), lang: AsaasLang.en),
        '3:05 PM',
      );
      // A time stamped in another zone is moved to UTC+3 first.
      expect(formatTime(DateTime.parse('2026-12-07T15:05:00+05:00')), '1:05 م');
    });

    test('formatDay shows the year only when it is not the current year', () {
      final now = DateTime.utc(2026, 12, 7, 10);
      expect(formatDay(DateTime.utc(2026, 12, 7, 22), now: now), '8 ديسمبر');
      expect(formatDay(DateTime.utc(2026, 12, 7, 20), now: now), '7 ديسمبر');
      expect(formatDay(DateTime.utc(2025, 3, 1, 9), now: now), '1 مارس 2025');
      expect(
        formatDay(DateTime.utc(2025, 3, 1, 9), now: now, lang: AsaasLang.en),
        '1 March 2025',
      );
      // 22:00 UTC on New Year's Eve is already the 1st of January in Sana'a.
      expect(formatDay(DateTime.utc(2025, 12, 31, 22), now: now), '1 يناير');
    });

    test('the zone is a setting', () {
      asaasZoneOffset = Duration.zero;
      expect(formatTime(DateTime.utc(2026, 12, 7, 12, 5)), '12:05 م');
    });
  });
}
