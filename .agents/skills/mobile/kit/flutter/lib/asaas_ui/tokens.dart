import 'package:flutter/material.dart';

/// The asaas-ui web tokens (`styles/tokens.css`) as Flutter colours.
///
/// Phones get no backdrop blur behind scrolling content, so the web's glass becomes soft opaque cards
/// ([card], [cardStrong]) with a [hairline] edge. Dark is its own palette, not an inversion.
/// Read them with `context.asaas`.
@immutable
class AsaasTokens extends ThemeExtension<AsaasTokens> {
  const AsaasTokens({
    required this.brightness,
    required this.bg,
    required this.card,
    required this.cardStrong,
    required this.text,
    required this.text2,
    required this.text3,
    required this.hairline,
    required this.accent,
    required this.accentFill,
    required this.onAccent,
    required this.ink,
    required this.onInk,
    required this.gold,
    required this.paid,
    required this.paidBg,
    required this.partial,
    required this.partialBg,
    required this.unpaid,
    required this.unpaidBg,
    required this.overlay,
  });

  final Brightness brightness;

  /// Page background.
  final Color bg;

  /// Soft opaque card (the web's glass).
  final Color card;

  /// Raised card, fields, selected segment.
  final Color cardStrong;

  final Color text;
  final Color text2;
  final Color text3;
  final Color hairline;

  /// Gold for text and lines on the page.
  final Color accent;

  /// Gold for filled surfaces (the primary button).
  final Color accentFill;
  final Color onAccent;
  final Color ink;
  final Color onInk;
  final Color gold;

  /// State colours, reserved for paid / partly paid / not paid; always with an icon and a word.
  final Color paid;
  final Color paidBg;
  final Color partial;
  final Color partialBg;
  final Color unpaid;
  final Color unpaidBg;

  /// Behind sheets and dialogs.
  final Color overlay;

  bool get isDark => brightness == Brightness.dark;

  static const AsaasTokens light = AsaasTokens(
    brightness: Brightness.light,
    bg: Color(0xFFECE5D7),
    card: Color(0xFFF8F3EA),
    cardStrong: Color(0xFFFFFDF9),
    text: Color(0xFF221F1F),
    text2: Color.fromRGBO(34, 31, 31, 0.7),
    text3: Color.fromRGBO(34, 31, 31, 0.5),
    hairline: Color.fromRGBO(34, 31, 31, 0.1),
    accent: Color(0xFF8F6626),
    accentFill: Color(0xFFBA9555),
    onAccent: Color(0xFFFFFFFF),
    ink: Color(0xFF221F1F),
    onInk: Color(0xFFF6F0E5),
    gold: Color(0xFFD8B36F),
    paid: Color(0xFF23744A),
    paidBg: Color.fromRGBO(35, 116, 74, 0.12),
    partial: Color(0xFF9A5F05),
    partialBg: Color.fromRGBO(154, 95, 5, 0.12),
    unpaid: Color(0xFFB0342C),
    unpaidBg: Color.fromRGBO(176, 52, 44, 0.1),
    overlay: Color.fromRGBO(20, 16, 14, 0.45),
  );

  static const AsaasTokens dark = AsaasTokens(
    brightness: Brightness.dark,
    bg: Color(0xFF141111),
    card: Color(0xFF1F1A18),
    cardStrong: Color(0xFF2A2320),
    text: Color(0xFFF6F0E5),
    text2: Color.fromRGBO(246, 240, 229, 0.72),
    text3: Color.fromRGBO(246, 240, 229, 0.5),
    hairline: Color.fromRGBO(246, 240, 229, 0.1),
    accent: Color(0xFFD8B36F),
    accentFill: Color(0xFFC39F5E),
    onAccent: Color(0xFF1B1714),
    ink: Color(0xFF0D0B0A),
    onInk: Color(0xFFF6F0E5),
    gold: Color(0xFFD8B36F),
    paid: Color(0xFF6FCF98),
    paidBg: Color.fromRGBO(111, 207, 152, 0.14),
    partial: Color(0xFFF0B65A),
    partialBg: Color.fromRGBO(240, 182, 90, 0.14),
    unpaid: Color(0xFFF4877B),
    unpaidBg: Color.fromRGBO(244, 135, 123, 0.14),
    overlay: Color.fromRGBO(0, 0, 0, 0.6),
  );

  static AsaasTokens of(Brightness brightness) =>
      brightness == Brightness.dark ? dark : light;

  @override
  AsaasTokens copyWith({
    Brightness? brightness,
    Color? bg,
    Color? card,
    Color? cardStrong,
    Color? text,
    Color? text2,
    Color? text3,
    Color? hairline,
    Color? accent,
    Color? accentFill,
    Color? onAccent,
    Color? ink,
    Color? onInk,
    Color? gold,
    Color? paid,
    Color? paidBg,
    Color? partial,
    Color? partialBg,
    Color? unpaid,
    Color? unpaidBg,
    Color? overlay,
  }) {
    return AsaasTokens(
      brightness: brightness ?? this.brightness,
      bg: bg ?? this.bg,
      card: card ?? this.card,
      cardStrong: cardStrong ?? this.cardStrong,
      text: text ?? this.text,
      text2: text2 ?? this.text2,
      text3: text3 ?? this.text3,
      hairline: hairline ?? this.hairline,
      accent: accent ?? this.accent,
      accentFill: accentFill ?? this.accentFill,
      onAccent: onAccent ?? this.onAccent,
      ink: ink ?? this.ink,
      onInk: onInk ?? this.onInk,
      gold: gold ?? this.gold,
      paid: paid ?? this.paid,
      paidBg: paidBg ?? this.paidBg,
      partial: partial ?? this.partial,
      partialBg: partialBg ?? this.partialBg,
      unpaid: unpaid ?? this.unpaid,
      unpaidBg: unpaidBg ?? this.unpaidBg,
      overlay: overlay ?? this.overlay,
    );
  }

  @override
  AsaasTokens lerp(covariant ThemeExtension<AsaasTokens>? other, double t) {
    if (other is! AsaasTokens) return this;
    Color mix(Color a, Color b) => Color.lerp(a, b, t)!;
    return AsaasTokens(
      brightness: t < 0.5 ? brightness : other.brightness,
      bg: mix(bg, other.bg),
      card: mix(card, other.card),
      cardStrong: mix(cardStrong, other.cardStrong),
      text: mix(text, other.text),
      text2: mix(text2, other.text2),
      text3: mix(text3, other.text3),
      hairline: mix(hairline, other.hairline),
      accent: mix(accent, other.accent),
      accentFill: mix(accentFill, other.accentFill),
      onAccent: mix(onAccent, other.onAccent),
      ink: mix(ink, other.ink),
      onInk: mix(onInk, other.onInk),
      gold: mix(gold, other.gold),
      paid: mix(paid, other.paid),
      paidBg: mix(paidBg, other.paidBg),
      partial: mix(partial, other.partial),
      partialBg: mix(partialBg, other.partialBg),
      unpaid: mix(unpaid, other.unpaid),
      unpaidBg: mix(unpaidBg, other.unpaidBg),
      overlay: mix(overlay, other.overlay),
    );
  }
}

/// Corner radii, the same steps as the web kit.
abstract final class AsaasRadius {
  static const double sm = 12;
  static const double md = 16;
  static const double lg = 22;
  static const double xl = 28;
  static const double pill = 999;
}

/// Spacing steps.
abstract final class AsaasSpace {
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 20;
  static const double xxl = 24;
  static const double xxxl = 32;
}

/// The smallest thing a finger has to hit (Android asks 48dp, iOS 44pt).
const double asaasTapSize = 48;

/// Content stops growing here on tablets and wide phones in landscape.
const double asaasMaxWidth = 560;
