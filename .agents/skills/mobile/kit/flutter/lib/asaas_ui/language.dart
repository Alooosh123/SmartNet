import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'storage.dart';

/// The two interface languages. Arabic (right to left) is the default.
enum AsaasLang {
  ar,
  en;

  Locale get locale => Locale(name);
  bool get isRtl => this == AsaasLang.ar;
  TextDirection get textDirection =>
      isRtl ? TextDirection.rtl : TextDirection.ltr;

  static AsaasLang parse(String? code) =>
      code != null && code.toLowerCase().startsWith('en')
      ? AsaasLang.en
      : AsaasLang.ar;
}

/// The person's language: Arabic until they switch, then their choice, kept in secure storage.
///
/// Give [locale] to `MaterialApp.locale` with [AsaasLanguage.supportedLocales] and
/// [asaasLocalizationsDelegates]: Flutter then flips the whole app between right to left and left to
/// right as soon as the language changes, with no restart.
class AsaasLanguage extends ChangeNotifier {
  AsaasLanguage({AsaasSecureStorage? storage, AsaasLang initial = AsaasLang.ar})
    : _storage = storage ?? AsaasSecureStorage(),
      _lang = initial;

  static const String storageKey = 'asaas.lang';
  static const List<Locale> supportedLocales = [Locale('ar'), Locale('en')];

  final AsaasSecureStorage _storage;
  AsaasLang _lang;

  AsaasLang get lang => _lang;
  Locale get locale => _lang.locale;
  bool get isRtl => _lang.isRtl;
  TextDirection get textDirection => _lang.textDirection;

  /// Reads the saved choice. Await it before `runApp` so the first frame is already in the right language.
  Future<void> load() async {
    try {
      final saved = await _storage.get(storageKey);
      if (saved == null) return;
      final next = AsaasLang.parse(saved);
      if (next != _lang) {
        _lang = next;
        notifyListeners();
      }
    } catch (_) {
      // A locked keychain: start in the default language.
    }
  }

  Future<void> set(AsaasLang next) async {
    if (next == _lang) return;
    _lang = next;
    notifyListeners();
    try {
      await _storage.set(storageKey, next.name);
    } catch (_) {
      // Remembering is best effort; the switch still applies now.
    }
  }
}

/// The delegates `MaterialApp.localizationsDelegates` needs for Arabic and English.
const List<LocalizationsDelegate<Object>> asaasLocalizationsDelegates = [
  GlobalMaterialLocalizations.delegate,
  GlobalWidgetsLocalizations.delegate,
  GlobalCupertinoLocalizations.delegate,
];

/// The kit's own words. Apps keep their own strings elsewhere.
enum AsaasKitText {
  retry,
  loadError,
  unexpectedError,
  offline,
  close,
  cancel,
  save,
  saving,
  loading,
  back,
  statusPaid,
  statusPartial,
  statusUnpaid,
  showPassword,
  hidePassword,

  /// Written after every amount by `formatMoney`.
  currency,
}

// Same wording as the web kit (asaas-ui lib/i18n.ts) where it has the word.
const Map<AsaasKitText, String> _ar = {
  AsaasKitText.retry: 'إعادة المحاولة',
  AsaasKitText.loadError: 'تعذر تحميل البيانات',
  AsaasKitText.unexpectedError: 'حدث خطأ غير متوقع',
  AsaasKitText.offline: 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى',
  AsaasKitText.close: 'إغلاق',
  AsaasKitText.cancel: 'إلغاء',
  AsaasKitText.save: 'حفظ',
  AsaasKitText.saving: 'جارٍ الحفظ…',
  AsaasKitText.loading: 'جارٍ التحميل',
  AsaasKitText.back: 'رجوع',
  AsaasKitText.statusPaid: 'مدفوع',
  AsaasKitText.statusPartial: 'جزئي',
  AsaasKitText.statusUnpaid: 'لم يدفع',
  AsaasKitText.showPassword: 'إظهار كلمة المرور',
  AsaasKitText.hidePassword: 'إخفاء كلمة المرور',
  AsaasKitText.currency: 'ر.ي',
};

const Map<AsaasKitText, String> _en = {
  AsaasKitText.retry: 'Try again',
  AsaasKitText.loadError: 'Could not load the data',
  AsaasKitText.unexpectedError: 'Something went wrong',
  AsaasKitText.offline:
      'Could not connect. Check your internet connection and try again',
  AsaasKitText.close: 'Close',
  AsaasKitText.cancel: 'Cancel',
  AsaasKitText.save: 'Save',
  AsaasKitText.saving: 'Saving…',
  AsaasKitText.loading: 'Loading',
  AsaasKitText.back: 'Back',
  AsaasKitText.statusPaid: 'Paid',
  AsaasKitText.statusPartial: 'Partial',
  AsaasKitText.statusUnpaid: 'Unpaid',
  AsaasKitText.showPassword: 'Show password',
  AsaasKitText.hidePassword: 'Hide password',
  AsaasKitText.currency: 'YER',
};

final Map<AsaasLang, Map<AsaasKitText, String>> _dictionaries = {
  AsaasLang.ar: {..._ar},
  AsaasLang.en: {..._en},
};

/// The language of the surrounding app (from `MaterialApp.locale`); Arabic when there is none.
AsaasLang asaasLangOf(BuildContext context) =>
    AsaasLang.parse(Localizations.maybeLocaleOf(context)?.languageCode);

/// A kit word in the app's current language.
String kitText(BuildContext context, AsaasKitText key) =>
    kitTextIn(asaasLangOf(context), key);

/// A kit word in a given language, for code without a [BuildContext] (the API client).
String kitTextIn(AsaasLang lang, AsaasKitText key) =>
    _dictionaries[lang]![key]!;

/// Rewords kit entries for one language, e.g. `setKitText(AsaasLang.en, {AsaasKitText.retry: 'Retry'})`.
void setKitText(AsaasLang lang, Map<AsaasKitText, String> entries) =>
    _dictionaries[lang]!.addAll(entries);

@visibleForTesting
void resetKitText() {
  _dictionaries[AsaasLang.ar] = {..._ar};
  _dictionaries[AsaasLang.en] = {..._en};
}

extension AsaasLangContext on BuildContext {
  /// The app's current kit language.
  AsaasLang get asaasLang => asaasLangOf(this);
}
