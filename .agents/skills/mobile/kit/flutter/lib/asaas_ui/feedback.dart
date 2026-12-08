import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'api.dart';
import 'icon_paths.dart';
import 'icons.dart';
import 'language.dart';
import 'motion.dart';
import 'theme.dart';
import 'tokens.dart';
import 'widgets.dart';

/// A soft pulsing placeholder block, shaped like the content on its way. Still under reduced motion.
class AsaasSkeleton extends StatefulWidget {
  const AsaasSkeleton({
    super.key,
    this.width,
    this.height = 14,
    this.radius = AsaasRadius.sm,
    this.round = false,
  });

  /// Null takes the available width.
  final double? width;
  final double height;
  final double radius;

  /// A circle (avatars), [height] across.
  final bool round;

  @override
  State<AsaasSkeleton> createState() => _AsaasSkeletonState();
}

class _AsaasSkeletonState extends State<AsaasSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
    value: 1,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (asaasReduceMotion(context)) {
      _pulse
        ..stop()
        ..value = 1;
    } else if (!_pulse.isAnimating) {
      _pulse.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    return ExcludeSemantics(
      child: FadeTransition(
        opacity: Tween<double>(
          begin: 0.45,
          end: 1,
        ).animate(CurvedAnimation(parent: _pulse, curve: Curves.easeInOut)),
        child: Container(
          width: widget.round ? widget.height : widget.width,
          height: widget.height,
          decoration: BoxDecoration(
            color: t.text.withValues(alpha: t.isDark ? 0.1 : 0.08),
            borderRadius: BorderRadius.circular(
              widget.round ? widget.height / 2 : widget.radius,
            ),
          ),
        ),
      ),
    );
  }
}

/// Three gold beads rising in a wave: the kit's loading mark. Still under reduced motion.
class AsaasGoldDots extends StatefulWidget {
  const AsaasGoldDots({super.key, this.size = 9});

  final double size;

  @override
  State<AsaasGoldDots> createState() => _AsaasGoldDotsState();
}

class _AsaasGoldDotsState extends State<AsaasGoldDots>
    with SingleTickerProviderStateMixin {
  late final AnimationController _wave = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (asaasReduceMotion(context)) {
      _wave
        ..stop()
        ..value = 0;
    } else if (!_wave.isAnimating) {
      _wave.repeat();
    }
  }

  @override
  void dispose() {
    _wave.dispose();
    super.dispose();
  }

  double _bump(int i) {
    final start = i * 0.18;
    final v = _wave.value;
    if (v <= start || v >= start + 0.44) return 0;
    return v < start + 0.22 ? (v - start) / 0.22 : (start + 0.44 - v) / 0.22;
  }

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final size = widget.size;
    return Semantics(
      label: kitText(context, AsaasKitText.loading),
      child: SizedBox(
        height: size * 3,
        child: AnimatedBuilder(
          animation: _wave,
          builder: (context, _) => Row(
            mainAxisSize: MainAxisSize.min,
            spacing: size * 0.7,
            children: [
              for (var i = 0; i < 3; i++)
                Transform.translate(
                  offset: Offset(0, -size * 0.9 * _bump(i)),
                  child: Transform.scale(
                    scale: 0.85 + 0.3 * _bump(i),
                    child: Container(
                      width: size,
                      height: size,
                      decoration: BoxDecoration(
                        color: t.accentFill.withValues(
                          alpha: 0.35 + 0.65 * _bump(i),
                        ),
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// A page or section on its way.
class AsaasLoadingState extends StatelessWidget {
  const AsaasLoadingState({super.key, this.label});

  /// Shown under the dots, e.g. what is loading.
  final String? label;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsetsDirectional.symmetric(
        vertical: 56,
        horizontal: AsaasSpace.xxl,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: AsaasSpace.md,
        children: [
          const Center(child: AsaasGoldDots()),
          if (label != null) AsaasMuted(label!, align: TextAlign.center),
        ],
      ),
    );
  }
}

/// A load that failed: what happened, and a way to try again.
/// The message is the server's (an [AsaasApiException]) or the kit's "unexpected error".
class AsaasErrorState extends StatelessWidget {
  const AsaasErrorState({super.key, required this.error, this.onRetry});

  final Object? error;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final failure = error;
    final message = failure is AsaasApiException
        ? failure.message
        : kitText(context, AsaasKitText.unexpectedError);
    return Semantics(
      liveRegion: true,
      child: Padding(
        padding: const EdgeInsetsDirectional.symmetric(
          vertical: 40,
          horizontal: AsaasSpace.xxl,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: AsaasSpace.md,
          children: [
            AsaasIconTile(
              AsaasIconName.alert,
              size: 52,
              color: t.unpaid,
              background: t.unpaidBg,
            ),
            AsaasTitle(
              kitText(context, AsaasKitText.loadError),
              size: 19,
              align: TextAlign.center,
            ),
            AsaasMuted(message, align: TextAlign.center),
            if (onRetry != null)
              AsaasButton(
                label: kitText(context, AsaasKitText.retry),
                icon: AsaasIconName.refresh,
                variant: AsaasButtonVariant.secondary,
                onPressed: onRetry,
              ),
          ],
        ),
      ),
    );
  }
}

/// Nothing here yet: an icon, a title, a sentence, and the action that fills the page.
class AsaasEmptyState extends StatelessWidget {
  const AsaasEmptyState({
    super.key,
    required this.title,
    this.body,
    this.action,
    this.icon = AsaasIconName.file,
  });

  final String title;
  final String? body;
  final Widget? action;
  final AsaasIconName icon;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsetsDirectional.symmetric(
        vertical: 36,
        horizontal: AsaasSpace.xxl,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: AsaasSpace.md,
        children: [
          AsaasIconTile(
            icon,
            size: 64,
            idle: true,
            delay: const Duration(milliseconds: 300),
          ),
          AsaasTitle(title, size: 20, align: TextAlign.center),
          if (body != null)
            AsaasMuted(body!, size: 14, align: TextAlign.center),
          if (action != null)
            Padding(
              padding: const EdgeInsetsDirectional.only(top: 4),
              child: action,
            ),
        ],
      ),
    );
  }
}

/* ───────── Toast ───────── */

enum AsaasToastTone { ok, error }

OverlayEntry? _currentToast;

/// A short message at the top of the screen for 2.6 seconds, read out by screen readers.
/// A new toast replaces the one showing.
void showAsaasToast(
  BuildContext context,
  String text, {
  AsaasToastTone tone = AsaasToastTone.ok,
}) {
  final overlay = Overlay.maybeOf(context, rootOverlay: true);
  if (overlay == null) return;
  final previous = _currentToast;
  if (previous != null && previous.mounted) previous.remove();
  if (tone == AsaasToastTone.error) {
    HapticFeedback.mediumImpact();
  } else {
    HapticFeedback.lightImpact();
  }
  asaasAnnounce(context, text);
  late final OverlayEntry entry;
  entry = OverlayEntry(
    builder: (_) => _Toast(
      text: text,
      tone: tone,
      onDone: () {
        if (entry.mounted) entry.remove();
        if (identical(_currentToast, entry)) _currentToast = null;
      },
    ),
  );
  _currentToast = entry;
  overlay.insert(entry);
}

class _Toast extends StatefulWidget {
  const _Toast({required this.text, required this.tone, required this.onDone});

  final String text;
  final AsaasToastTone tone;
  final VoidCallback onDone;

  @override
  State<_Toast> createState() => _ToastState();
}

class _ToastState extends State<_Toast> with SingleTickerProviderStateMixin {
  late final AnimationController _show = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 320),
    reverseDuration: const Duration(milliseconds: 220),
  );
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _show.forward();
    _timer = Timer(const Duration(milliseconds: 2600), () async {
      if (!mounted) return;
      await _show.reverse();
      if (mounted) widget.onDone();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _show.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final error = widget.tone == AsaasToastTone.error;
    final bg = error ? t.unpaid : t.ink;
    final fg = error ? t.onAccent : t.onInk;
    final reduce = asaasReduceMotion(context);
    final curve = CurvedAnimation(
      parent: _show,
      curve: Curves.easeOutBack,
      reverseCurve: Curves.easeIn,
    );
    return PositionedDirectional(
      top: MediaQuery.paddingOf(context).top + 10,
      start: AsaasSpace.lg,
      end: AsaasSpace.lg,
      child: IgnorePointer(
        child: Semantics(
          liveRegion: true,
          container: true,
          child: AnimatedBuilder(
            animation: curve,
            builder: (context, child) => Opacity(
              opacity: _show.value,
              child: Transform.translate(
                offset: Offset(0, reduce ? 0 : -24 * (1 - curve.value)),
                child: Transform.scale(
                  scale: reduce ? 1 : 0.94 + 0.06 * curve.value,
                  child: child,
                ),
              ),
            ),
            child: Center(
              child: Container(
                constraints: const BoxConstraints(maxWidth: 520),
                padding: const EdgeInsetsDirectional.symmetric(
                  horizontal: AsaasSpace.lg,
                  vertical: AsaasSpace.md,
                ),
                decoration: BoxDecoration(
                  color: bg,
                  borderRadius: BorderRadius.circular(AsaasRadius.pill),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.18),
                      blurRadius: 18,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 10,
                  children: [
                    AsaasIcon(
                      error ? AsaasIconName.alert : AsaasIconName.check,
                      size: 18,
                      color: fg,
                    ),
                    Flexible(
                      child: Material(
                        type: MaterialType.transparency,
                        child: AsaasText(
                          widget.text,
                          size: 13.5,
                          weight: FontWeight.w500,
                          color: fg,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
