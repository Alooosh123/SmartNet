import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

import 'format.dart';
import 'icon_paths.dart';
import 'icons.dart';
import 'language.dart';
import 'motion.dart';
import 'theme.dart';
import 'tokens.dart';

/// Reads [message] out on iOS. Android reads live regions by itself (and discourages announcements),
/// so the kit marks changing messages as live regions and only adds this on iOS.
void asaasAnnounce(BuildContext context, String message) {
  if (defaultTargetPlatform != TargetPlatform.iOS) return;
  SemanticsService.sendAnnouncement(
    View.of(context),
    message,
    Directionality.of(context),
  );
}

/* ───────── Text: three type roles ───────── */

/// Interface text and every number: Thmanyah Sans.
class AsaasText extends StatelessWidget {
  const AsaasText(
    this.text, {
    super.key,
    this.size = 15,
    this.weight = FontWeight.w400,
    this.color,
    this.align,
    this.maxLines,
    this.overflow,
  });

  final String text;
  final double size;
  final FontWeight weight;
  final Color? color;
  final TextAlign? align;
  final int? maxLines;
  final TextOverflow? overflow;

  static TextStyle style(
    BuildContext context, {
    double size = 15,
    FontWeight weight = FontWeight.w400,
    Color? color,
  }) => TextStyle(
    fontFamily: AsaasFonts.sans,
    fontSize: size,
    fontWeight: weight,
    color: color ?? context.asaas.text,
    height: 1.55,
  );

  @override
  Widget build(BuildContext context) => Text(
    text,
    style: style(context, size: size, weight: weight, color: color),
    textAlign: align,
    maxLines: maxLines,
    overflow: overflow,
  );
}

/// Page, section, card and sheet titles: Thmanyah Serif Display, announced as a heading.
class AsaasTitle extends StatelessWidget {
  const AsaasTitle(
    this.text, {
    super.key,
    this.size = 22,
    this.color,
    this.align,
    this.maxLines,
  });

  final String text;
  final double size;
  final Color? color;
  final TextAlign? align;
  final int? maxLines;

  @override
  Widget build(BuildContext context) => Semantics(
    header: true,
    child: Text(
      text,
      style: TextStyle(
        fontFamily: AsaasFonts.display,
        fontSize: size,
        fontWeight: FontWeight.w700,
        color: color ?? context.asaas.text,
        height: 1.45,
      ),
      textAlign: align,
      maxLines: maxLines,
      overflow: maxLines == null ? null : TextOverflow.ellipsis,
    ),
  );
}

/// Paragraphs and longer descriptions: Thmanyah Serif Text.
class AsaasParagraph extends StatelessWidget {
  const AsaasParagraph(
    this.text, {
    super.key,
    this.size = 15,
    this.color,
    this.align,
  });

  final String text;
  final double size;
  final Color? color;
  final TextAlign? align;

  @override
  Widget build(BuildContext context) => Text(
    text,
    style: TextStyle(
      fontFamily: AsaasFonts.text,
      fontSize: size,
      fontWeight: FontWeight.w400,
      color: color ?? context.asaas.text,
      height: 1.75,
    ),
    textAlign: align,
  );
}

/// Secondary interface text (captions, hints, sub-titles).
class AsaasMuted extends StatelessWidget {
  const AsaasMuted(
    this.text, {
    super.key,
    this.size = 13,
    this.align,
    this.maxLines,
  });

  final String text;
  final double size;
  final TextAlign? align;
  final int? maxLines;

  @override
  Widget build(BuildContext context) => AsaasText(
    text,
    size: size,
    color: context.asaas.text2,
    align: align,
    maxLines: maxLines,
    overflow: maxLines == null ? null : TextOverflow.ellipsis,
  );
}

/* ───────── Surfaces ───────── */

/// A soft opaque card with a hairline edge: the web kit's glass, on a phone.
class AsaasCard extends StatelessWidget {
  const AsaasCard({
    super.key,
    required this.child,
    this.strong = false,
    this.padding = const EdgeInsetsDirectional.all(AsaasSpace.lg),
    this.onTap,
  });

  final Widget child;

  /// The raised card colour, for the one card that leads a page.
  final bool strong;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final card = DecoratedBox(
      decoration: BoxDecoration(
        color: strong ? t.cardStrong : t.card,
        borderRadius: BorderRadius.circular(AsaasRadius.lg),
        border: Border.all(color: t.hairline, width: 0),
      ),
      child: Padding(padding: padding, child: child),
    );
    if (onTap == null) return card;
    return AsaasPressScale(
      onTap: onTap,
      scaleTo: 0.98,
      borderRadius: BorderRadius.circular(AsaasRadius.lg),
      child: card,
    );
  }
}

/* ───────── Buttons ───────── */

enum AsaasButtonVariant { primary, secondary, ghost, danger }

/// A pill button at least 52 high. Disabled when [onPressed] is null; while [loading] it shows a spinner
/// in place of its icon and ignores taps.
class AsaasButton extends StatelessWidget {
  const AsaasButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.variant = AsaasButtonVariant.primary,
    this.loading = false,
    this.icon,
    this.expand = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final AsaasButtonVariant variant;
  final bool loading;
  final AsaasIconName? icon;

  /// Takes the full width.
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final (Color bg, Color fg, Color? border) = switch (variant) {
      AsaasButtonVariant.primary => (t.accentFill, t.onAccent, null),
      AsaasButtonVariant.secondary => (t.cardStrong, t.text, t.hairline),
      AsaasButtonVariant.ghost => (Colors.transparent, t.text, t.hairline),
      AsaasButtonVariant.danger => (t.unpaid, t.onAccent, null),
    };
    final enabled = onPressed != null && !loading;

    final body = AnimatedOpacity(
      opacity: onPressed == null ? 0.5 : (loading ? 0.85 : 1),
      duration: const Duration(milliseconds: 160),
      child: Container(
        constraints: const BoxConstraints(
          minHeight: 52,
          minWidth: asaasTapSize,
        ),
        padding: const EdgeInsetsDirectional.symmetric(
          horizontal: 22,
          vertical: 10,
        ),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(AsaasRadius.pill),
          border: border == null ? null : Border.all(color: border),
          boxShadow: variant == AsaasButtonVariant.primary && enabled
              ? [
                  BoxShadow(
                    color: t.accent.withValues(alpha: 0.25),
                    blurRadius: 12,
                    offset: const Offset(0, 6),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          spacing: 8,
          children: [
            if (loading)
              SizedBox.square(
                dimension: 18,
                child: CircularProgressIndicator(strokeWidth: 2, color: fg),
              )
            else if (icon != null)
              AsaasIcon(icon!, size: 19, color: fg),
            Flexible(
              child: AsaasText(
                label,
                size: 15,
                weight: FontWeight.w700,
                color: fg,
                align: TextAlign.center,
              ),
            ),
          ],
        ),
      ),
    );

    return Semantics(
      button: true,
      enabled: enabled,
      label: label,
      value: loading ? kitText(context, AsaasKitText.loading) : null,
      onTap: enabled ? onPressed : null,
      excludeSemantics: true,
      child: AsaasPressScale(
        onTap: enabled ? onPressed : null,
        scaleTo: 0.97,
        child: body,
      ),
    );
  }
}

/// A round 48×48 icon button. [label] is what a screen reader says and what a long press shows.
class AsaasIconButton extends StatelessWidget {
  const AsaasIconButton({
    super.key,
    required this.icon,
    required this.label,
    required this.onPressed,
    this.color,
    this.background,
  });

  final AsaasIconName icon;
  final String label;
  final VoidCallback? onPressed;
  final Color? color;
  final Color? background;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    return Semantics(
      button: true,
      enabled: onPressed != null,
      label: label,
      onTap: onPressed,
      excludeSemantics: true,
      child: Tooltip(
        message: label,
        excludeFromSemantics: true,
        child: AsaasPressScale(
          onTap: onPressed,
          scaleTo: 0.92,
          child: Opacity(
            opacity: onPressed == null ? 0.5 : 1,
            child: Container(
              width: asaasTapSize,
              height: asaasTapSize,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: background ?? t.cardStrong,
                shape: BoxShape.circle,
              ),
              child: AsaasIcon(icon, size: 20, color: color ?? t.text),
            ),
          ),
        ),
      ),
    );
  }
}

/* ───────── Fields ───────── */

/// A labelled text field. The label sits above it; [error] replaces [hint] under it and is read out
/// when it appears. [password] hides the text with a show/hide button.
class AsaasField extends StatefulWidget {
  const AsaasField({
    super.key,
    required this.label,
    this.hint,
    this.error,
    this.placeholder,
    this.controller,
    this.focusNode,
    this.onChanged,
    this.onSubmitted,
    this.keyboardType,
    this.textInputAction,
    this.inputFormatters,
    this.autofillHints,
    this.textDirection,
    this.icon,
    this.password = false,
    this.enabled = true,
    this.autofocus = false,
    this.maxLines = 1,
  });

  final String label;
  final String? hint;
  final String? error;
  final String? placeholder;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;

  /// Add [asaasLatinDigitsFormatter] to number, phone and code fields.
  final List<TextInputFormatter>? inputFormatters;
  final Iterable<String>? autofillHints;

  /// Force left to right for phone numbers, emails and codes inside an Arabic page.
  final TextDirection? textDirection;
  final AsaasIconName? icon;
  final bool password;
  final bool enabled;
  final bool autofocus;
  final int maxLines;

  @override
  State<AsaasField> createState() => _AsaasFieldState();
}

class _AsaasFieldState extends State<AsaasField> {
  bool _hidden = true;

  @override
  void didUpdateWidget(AsaasField old) {
    super.didUpdateWidget(old);
    final error = widget.error;
    if (error != null && error != old.error) asaasAnnounce(context, error);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final error = widget.error;
    OutlineInputBorder edge(Color color) => OutlineInputBorder(
      borderRadius: BorderRadius.circular(AsaasRadius.md),
      borderSide: BorderSide(color: color, width: 1.5),
    );
    final hide = widget.password && _hidden;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 6,
      children: [
        ExcludeSemantics(
          child: AsaasText(
            widget.label,
            size: 13,
            weight: FontWeight.w500,
            color: t.text2,
          ),
        ),
        Semantics(
          label: widget.label,
          child: TextField(
            controller: widget.controller,
            focusNode: widget.focusNode,
            onChanged: widget.onChanged,
            onSubmitted: widget.onSubmitted,
            keyboardType: widget.keyboardType,
            textInputAction: widget.textInputAction,
            inputFormatters: widget.inputFormatters,
            autofillHints: widget.autofillHints,
            textDirection: widget.textDirection,
            enabled: widget.enabled,
            autofocus: widget.autofocus,
            obscureText: hide,
            enableSuggestions: !widget.password,
            autocorrect: !widget.password,
            maxLines: widget.password ? 1 : widget.maxLines,
            minLines: 1,
            style: AsaasText.style(context, size: 15),
            cursorColor: t.accentFill,
            decoration: InputDecoration(
              hintText: widget.placeholder,
              hintStyle: AsaasText.style(context, size: 15, color: t.text3),
              filled: true,
              fillColor: t.cardStrong,
              isDense: false,
              constraints: const BoxConstraints(minHeight: 52),
              contentPadding: const EdgeInsetsDirectional.symmetric(
                horizontal: 14,
                vertical: 14,
              ),
              enabledBorder: edge(error != null ? t.unpaid : t.hairline),
              disabledBorder: edge(t.hairline),
              focusedBorder: edge(error != null ? t.unpaid : t.accentFill),
              border: edge(t.hairline),
              prefixIcon: widget.icon == null
                  ? null
                  : Padding(
                      padding: const EdgeInsetsDirectional.only(
                        start: 12,
                        end: 8,
                      ),
                      child: AsaasIcon(widget.icon!, size: 20, color: t.text2),
                    ),
              prefixIconConstraints: const BoxConstraints(
                minWidth: 40,
                minHeight: 40,
              ),
              suffixIcon: widget.password
                  ? AsaasIconButton(
                      icon: _hidden ? AsaasIconName.eye : AsaasIconName.eyeOff,
                      label: kitText(
                        context,
                        _hidden
                            ? AsaasKitText.showPassword
                            : AsaasKitText.hidePassword,
                      ),
                      background: Colors.transparent,
                      color: t.text2,
                      onPressed: () => setState(() => _hidden = !_hidden),
                    )
                  : null,
            ),
          ),
        ),
        if (error != null)
          Semantics(
            liveRegion: true,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 6,
              children: [
                Padding(
                  padding: const EdgeInsetsDirectional.only(top: 2),
                  child: AsaasIcon(
                    AsaasIconName.alert,
                    size: 16,
                    color: t.unpaid,
                  ),
                ),
                Expanded(child: AsaasText(error, size: 12.5, color: t.unpaid)),
              ],
            ),
          )
        else if (widget.hint != null)
          AsaasText(widget.hint!, size: 12, color: t.text3),
      ],
    );
  }
}

/// Turns Arabic-Indic and Persian digits into 0-9 as they are typed.
final TextInputFormatter asaasLatinDigitsFormatter =
    TextInputFormatter.withFunction(
      (oldValue, newValue) =>
          newValue.copyWith(text: latinDigits(newValue.text)),
    );

/* ───────── Choices ───────── */

/// One option of an [AsaasSegmented].
@immutable
class AsaasSegment<T> {
  const AsaasSegment(this.value, this.label, {this.icon});

  final T value;
  final String label;
  final AsaasIconName? icon;
}

/// Two to four mutually exclusive options in a pill track. [label] names the group for screen readers.
class AsaasSegmented<T> extends StatelessWidget {
  const AsaasSegmented({
    super.key,
    required this.value,
    required this.segments,
    required this.onChanged,
    required this.label,
  });

  final T value;
  final List<AsaasSegment<T>> segments;
  final ValueChanged<T> onChanged;
  final String label;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final last = segments.length - 1;
    return Semantics(
      container: true,
      label: label,
      explicitChildNodes: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          // In dark the raised card is close to a hairline track, so the track sinks to ink instead.
          color: t.isDark ? t.ink : t.hairline,
          borderRadius: BorderRadius.circular(AsaasRadius.pill),
        ),
        child: Row(
          children: [
            for (final (i, segment) in segments.indexed)
              Expanded(
                child: _SegmentButton(
                  label: segment.label,
                  icon: segment.icon,
                  selected: segment.value == value,
                  padding: EdgeInsetsDirectional.fromSTEB(
                    i == 0 ? 4 : 2,
                    4,
                    i == last ? 4 : 2,
                    4,
                  ),
                  onTap: () {
                    HapticFeedback.selectionClick();
                    if (segment.value != value) onChanged(segment.value);
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SegmentButton extends StatelessWidget {
  const _SegmentButton({
    required this.label,
    required this.icon,
    required this.selected,
    required this.padding,
    required this.onTap,
  });

  final String label;
  final AsaasIconName? icon;
  final bool selected;
  final EdgeInsetsGeometry padding;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final fg = selected ? t.text : t.text2;
    return Semantics(
      button: true,
      selected: selected,
      inMutuallyExclusiveGroup: true,
      label: label,
      onTap: onTap,
      excludeSemantics: true,
      child: AsaasPressScale(
        onTap: onTap,
        haptics: false,
        scaleTo: 0.97,
        child: Padding(
          padding: padding,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            curve: Curves.easeOut,
            constraints: const BoxConstraints(minHeight: 44),
            padding: const EdgeInsetsDirectional.symmetric(
              horizontal: 10,
              vertical: 6,
            ),
            decoration: BoxDecoration(
              color: selected
                  ? t.cardStrong
                  : t.cardStrong.withValues(alpha: 0),
              borderRadius: BorderRadius.circular(AsaasRadius.pill),
              border: Border.all(
                color: selected ? t.hairline : t.hairline.withValues(alpha: 0),
              ),
              boxShadow: selected
                  ? [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.06),
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
                    ]
                  : null,
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              spacing: 6,
              children: [
                if (icon != null) AsaasIcon(icon!, size: 17, color: fg),
                Flexible(
                  child: AsaasText(
                    label,
                    size: 13.5,
                    weight: selected ? FontWeight.w700 : FontWeight.w500,
                    color: fg,
                    align: TextAlign.center,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/* ───────── Status ───────── */

/// Paid / partly paid / not paid: the three states the status colours are for.
enum AsaasStatus { paid, partial, unpaid }

/// Status is colour + icon + word, never colour alone.
class AsaasStatusPill extends StatelessWidget {
  const AsaasStatusPill(this.status, {super.key});

  final AsaasStatus status;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final (
      Color fg,
      Color bg,
      AsaasIconName icon,
      AsaasKitText word,
    ) = switch (status) {
      AsaasStatus.paid => (
        t.paid,
        t.paidBg,
        AsaasIconName.checkCircle,
        AsaasKitText.statusPaid,
      ),
      AsaasStatus.partial => (
        t.partial,
        t.partialBg,
        AsaasIconName.clock,
        AsaasKitText.statusPartial,
      ),
      AsaasStatus.unpaid => (
        t.unpaid,
        t.unpaidBg,
        AsaasIconName.alert,
        AsaasKitText.statusUnpaid,
      ),
    };
    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(9, 4, 11, 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AsaasRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 5,
        children: [
          AsaasIcon(icon, size: 15, color: fg),
          Flexible(
            child: AsaasText(
              kitText(context, word),
              size: 12.5,
              weight: FontWeight.w700,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}
