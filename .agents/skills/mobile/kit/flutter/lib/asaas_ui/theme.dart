import 'package:flutter/material.dart';

import 'storage.dart';
import 'tokens.dart';

/// Thmanyah families, each with a job. The app declares them in its pubspec (see asaas_ui.dart);
/// without the files Flutter falls back to the phone's own font.
abstract final class AsaasFonts {
  /// The interface and every number. Weights 400, 500 and 700.
  static const String sans = 'ThmanyahSans';

  /// Page, section, card and sheet titles. Weight 700.
  static const String display = 'ThmanyahSerifDisplay';

  /// Paragraphs and longer descriptions. Weight 400.
  static const String text = 'ThmanyahSerifText';
}

TextStyle _style(
  String family,
  double size,
  FontWeight weight,
  Color color,
  double height,
) => TextStyle(
  fontFamily: family,
  fontSize: size,
  fontWeight: weight,
  color: color,
  height: height,
);

/// The Material 3 theme for one brightness, carrying [AsaasTokens] as an extension.
ThemeData asaasTheme(Brightness brightness) {
  final t = AsaasTokens.of(brightness);
  final scheme = ColorScheme(
    brightness: brightness,
    primary: t.accentFill,
    onPrimary: t.onAccent,
    secondary: t.accent,
    onSecondary: t.onAccent,
    error: t.unpaid,
    onError: t.onAccent,
    surface: t.card,
    onSurface: t.text,
    onSurfaceVariant: t.text2,
    surfaceContainerHighest: t.cardStrong,
    outline: t.hairline,
    outlineVariant: t.hairline,
    scrim: t.overlay,
    shadow: Colors.black,
    inverseSurface: t.ink,
    onInverseSurface: t.onInk,
  );

  final display = _style(AsaasFonts.display, 22, FontWeight.w700, t.text, 1.45);
  final body = _style(AsaasFonts.sans, 15, FontWeight.w400, t.text, 1.55);
  final label = _style(AsaasFonts.sans, 14, FontWeight.w500, t.text, 1.4);

  return ThemeData(
    brightness: brightness,
    colorScheme: scheme,
    fontFamily: AsaasFonts.sans,
    scaffoldBackgroundColor: t.bg,
    canvasColor: t.bg,
    extensions: [t],
    textTheme: TextTheme(
      displayLarge: display.copyWith(fontSize: 34),
      displayMedium: display.copyWith(fontSize: 30),
      displaySmall: display.copyWith(fontSize: 26),
      headlineLarge: display.copyWith(fontSize: 26),
      headlineMedium: display,
      headlineSmall: display.copyWith(fontSize: 20),
      titleLarge: display.copyWith(fontSize: 19),
      titleMedium: display.copyWith(fontSize: 16),
      titleSmall: label,
      bodyLarge: body,
      bodyMedium: body.copyWith(fontSize: 14),
      bodySmall: body.copyWith(fontSize: 12.5, color: t.text2),
      labelLarge: label.copyWith(fontSize: 15, fontWeight: FontWeight.w700),
      labelMedium: label,
      labelSmall: label.copyWith(fontSize: 11.5, color: t.text3),
    ),
    iconTheme: IconThemeData(color: t.text, size: 22),
    dividerTheme: DividerThemeData(color: t.hairline, thickness: 1, space: 1),
    progressIndicatorTheme: ProgressIndicatorThemeData(
      color: t.accentFill,
      linearTrackColor: t.hairline,
    ),
    textSelectionTheme: TextSelectionThemeData(
      cursorColor: t.accentFill,
      selectionColor: t.accentFill.withValues(alpha: 0.35),
      selectionHandleColor: t.accentFill,
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: t.bg,
      modalBackgroundColor: t.bg,
      surfaceTintColor: Colors.transparent,
      modalBarrierColor: t.overlay,
    ),
    tooltipTheme: TooltipThemeData(
      decoration: BoxDecoration(
        color: t.ink,
        borderRadius: BorderRadius.circular(AsaasRadius.sm),
      ),
      textStyle: label.copyWith(color: t.onInk, fontSize: 12.5),
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: t.ink,
      contentTextStyle: label.copyWith(color: t.onInk),
      behavior: SnackBarBehavior.floating,
    ),
  );
}

extension AsaasThemeContext on BuildContext {
  /// The kit's colours for the current theme.
  AsaasTokens get asaas =>
      Theme.of(this).extension<AsaasTokens>() ??
      AsaasTokens.of(Theme.of(this).brightness);
}

/// Light or dark: the app's own choice, light until the person switches, kept in secure storage.
///
/// Give [themeMode] to `MaterialApp.themeMode` with `theme: asaasTheme(Brightness.light)` and
/// `darkTheme: asaasTheme(Brightness.dark)`. The phone's setting is not followed: the brand is light first.
class AsaasThemeMode extends ChangeNotifier {
  AsaasThemeMode({
    AsaasSecureStorage? storage,
    Brightness initial = Brightness.light,
  }) : _storage = storage ?? AsaasSecureStorage(),
       _brightness = initial;

  static const String storageKey = 'asaas.scheme';

  final AsaasSecureStorage _storage;
  Brightness _brightness;

  Brightness get brightness => _brightness;
  bool get isDark => _brightness == Brightness.dark;
  ThemeMode get themeMode => isDark ? ThemeMode.dark : ThemeMode.light;

  /// Reads the saved choice. Await it before `runApp` so the first frame is already in the right colours.
  Future<void> load() async {
    try {
      final saved = await _storage.get(storageKey);
      final next = saved == 'dark' ? Brightness.dark : Brightness.light;
      if (saved != null && next != _brightness) {
        _brightness = next;
        notifyListeners();
      }
    } catch (_) {
      // A locked keychain: start light.
    }
  }

  Future<void> set(Brightness next) async {
    if (next == _brightness) return;
    _brightness = next;
    notifyListeners();
    try {
      await _storage.set(
        storageKey,
        next == Brightness.dark ? 'dark' : 'light',
      );
    } catch (_) {
      // Remembering is best effort; the switch still applies now.
    }
  }

  Future<void> toggle() => set(isDark ? Brightness.light : Brightness.dark);
}
