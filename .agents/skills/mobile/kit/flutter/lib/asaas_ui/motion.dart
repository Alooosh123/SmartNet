import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import 'icon_paths.dart';
import 'icons.dart';
import 'theme.dart';

/// True when the phone asks for less motion: everything then appears at once and stays still.
bool asaasReduceMotion(BuildContext context) =>
    MediaQuery.maybeDisableAnimationsOf(context) ?? false;

/// How an icon moves. Each one fits what the icon shows:
/// swing (a bell, a phone: a little ring), pop (a check, a star), bob (a pin, a bike: a small hop),
/// spin (a sun: one turn), beat (a wallet, a heart: two quick pulses), tilt (a pen: a nod).
enum AsaasMotion { swing, pop, bob, spin, beat, tilt }

/// The motion each icon gets when none is given; any icon not listed pops. Same map as the Expo kit.
const Map<AsaasIconName, AsaasMotion> asaasDefaultMotion = {
  AsaasIconName.phone: AsaasMotion.swing,
  AsaasIconName.chat: AsaasMotion.swing,
  AsaasIconName.message: AsaasMotion.swing,
  AsaasIconName.bell: AsaasMotion.swing,
  AsaasIconName.clock: AsaasMotion.swing,
  AsaasIconName.alert: AsaasMotion.swing,
  AsaasIconName.tag: AsaasMotion.swing,
  AsaasIconName.sun: AsaasMotion.spin,
  AsaasIconName.refresh: AsaasMotion.spin,
  AsaasIconName.settings: AsaasMotion.spin,
  AsaasIconName.moon: AsaasMotion.tilt,
  AsaasIconName.edit: AsaasMotion.tilt,
  AsaasIconName.receipt: AsaasMotion.tilt,
  AsaasIconName.file: AsaasMotion.tilt,
  AsaasIconName.signature: AsaasMotion.tilt,
  AsaasIconName.pin: AsaasMotion.bob,
  AsaasIconName.mapPin: AsaasMotion.bob,
  AsaasIconName.bike: AsaasMotion.bob,
  AsaasIconName.upload: AsaasMotion.bob,
  AsaasIconName.download: AsaasMotion.bob,
  AsaasIconName.send: AsaasMotion.bob,
  AsaasIconName.home: AsaasMotion.bob,
  AsaasIconName.logout: AsaasMotion.bob,
  AsaasIconName.arrowDown: AsaasMotion.bob,
  AsaasIconName.arrowUp: AsaasMotion.bob,
  AsaasIconName.rocket: AsaasMotion.bob,
  AsaasIconName.check: AsaasMotion.pop,
  AsaasIconName.checkCircle: AsaasMotion.pop,
  AsaasIconName.star: AsaasMotion.pop,
  AsaasIconName.sparkle: AsaasMotion.pop,
  AsaasIconName.user: AsaasMotion.pop,
  AsaasIconName.plus: AsaasMotion.pop,
  AsaasIconName.wallet: AsaasMotion.beat,
  AsaasIconName.bag: AsaasMotion.beat,
  AsaasIconName.heart: AsaasMotion.beat,
  AsaasIconName.vault: AsaasMotion.beat,
};

/// Piecewise-linear keyframes: [values] at the times [at] (0 → 1).
double _keys(double t, List<double> at, List<double> values) {
  if (t <= at.first) return values.first;
  for (var i = 1; i < at.length; i++) {
    if (t <= at[i]) {
      final span = at[i] - at[i - 1];
      final f = span == 0 ? 1.0 : (t - at[i - 1]) / span;
      return values[i - 1] + (values[i] - values[i - 1]) * f;
    }
  }
  return values.last;
}

double _deg(double degrees) => degrees * math.pi / 180;

Duration _durationOf(AsaasMotion motion) => switch (motion) {
  AsaasMotion.spin => const Duration(milliseconds: 900),
  AsaasMotion.beat => const Duration(milliseconds: 700),
  _ => const Duration(milliseconds: 620),
};

/// One frame of [motion] at progress [t] (0 → 1), for an icon of [size].
Widget _moved(AsaasMotion motion, double t, double size, Widget child) {
  switch (motion) {
    case AsaasMotion.swing:
      return Transform.rotate(
        angle: _deg(_keys(t, [0, .2, .4, .6, .8, 1], [0, -16, 12, -8, 4, 0])),
        child: child,
      );
    case AsaasMotion.pop:
      return Transform.scale(
        scale: _keys(t, [0, .35, .65, 1], [1, 1.28, .94, 1]),
        child: child,
      );
    case AsaasMotion.bob:
      final hop = size / 22 * 6;
      return Transform.translate(
        offset: Offset(
          0,
          _keys(t, [0, .35, .6, .8, 1], [0, -hop, 0, -hop / 3, 0]),
        ),
        child: Transform.scale(
          scaleX: 1,
          scaleY: _keys(t, [0, .58, .64, .72, 1], [1, 1, .88, 1, 1]),
          child: child,
        ),
      );
    case AsaasMotion.spin:
      final e = Curves.easeInOutCubic.transform(t);
      return Transform.rotate(
        angle: e * 2 * math.pi,
        child: Transform.scale(
          scale: _keys(e, [0, .5, 1], [1, 1.12, 1]),
          child: child,
        ),
      );
    case AsaasMotion.beat:
      return Transform.scale(
        scale: _keys(t, [0, .18, .36, .54, .72, 1], [1, 1.18, 1, 1.12, 1, 1]),
        child: child,
      );
    case AsaasMotion.tilt:
      return Transform.rotate(
        angle: _deg(_keys(t, [0, .3, .6, 1], [0, -18, 8, 0])),
        child: child,
      );
  }
}

/// A line icon that moves: once when it appears (after [delay]), again whenever [trigger] changes,
/// and, with [idle], every [every] on its own so a page never sits still. Still under reduced motion.
class AsaasAnimatedIcon extends StatefulWidget {
  const AsaasAnimatedIcon(
    this.name, {
    super.key,
    this.size = 22,
    this.color,
    this.motion,
    this.delay = Duration.zero,
    this.idle = false,
    this.every = const Duration(milliseconds: 4200),
    this.trigger,
    this.active = true,
    this.semanticLabel,
  });

  final AsaasIconName name;
  final double size;
  final Color? color;

  /// Defaults to the icon's own motion ([asaasDefaultMotion]), else pop.
  final AsaasMotion? motion;
  final Duration delay;
  final bool idle;
  final Duration every;

  /// Any value; the icon plays again each time it changes (a count, a selected tab).
  final Object? trigger;

  /// False keeps it still (a tab that is not the current one).
  final bool active;
  final String? semanticLabel;

  AsaasMotion get kind => motion ?? asaasDefaultMotion[name] ?? AsaasMotion.pop;

  @override
  State<AsaasAnimatedIcon> createState() => _AsaasAnimatedIconState();
}

class _AsaasAnimatedIconState extends State<AsaasAnimatedIcon>
    with SingleTickerProviderStateMixin {
  late final AnimationController _progress = AnimationController(vsync: this)
    ..addStatusListener(_onStatus);
  Timer? _timer;
  bool? _reduce;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reduce = asaasReduceMotion(context);
    if (reduce != _reduce) {
      _reduce = reduce;
      _schedule(widget.delay);
    }
  }

  @override
  void didUpdateWidget(AsaasAnimatedIcon old) {
    super.didUpdateWidget(old);
    if (old.trigger != widget.trigger ||
        old.active != widget.active ||
        old.idle != widget.idle ||
        old.every != widget.every ||
        old.kind != widget.kind) {
      _schedule(widget.delay);
    }
  }

  bool get _still => _reduce == true || !widget.active;

  void _schedule(Duration wait) {
    _timer?.cancel();
    if (_still) {
      _progress.value = 0;
      return;
    }
    _timer = Timer(wait, _play);
  }

  void _play() {
    if (!mounted || _still) return;
    _progress.duration = _durationOf(widget.kind);
    _progress.forward(from: 0);
  }

  void _onStatus(AnimationStatus status) {
    if (status == AnimationStatus.completed && widget.idle && mounted) {
      _progress.value = 0;
      _schedule(widget.every);
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final icon = AsaasIcon(
      widget.name,
      size: widget.size,
      color: widget.color,
      semanticLabel: widget.semanticLabel,
    );
    return AnimatedBuilder(
      animation: _progress,
      builder: (context, child) =>
          _moved(widget.kind, _progress.value, widget.size, child!),
      child: icon,
    );
  }
}

/// An animated icon in a soft rounded tile: the start of a list row, a feature, a stat.
class AsaasIconTile extends StatelessWidget {
  const AsaasIconTile(
    this.name, {
    super.key,
    this.color,
    this.background,
    this.size = 42,
    this.motion,
    this.delay = Duration.zero,
    this.idle = false,
    this.every = const Duration(milliseconds: 4200),
    this.trigger,
    this.active = true,
  });

  final AsaasIconName name;

  /// Defaults to the accent gold.
  final Color? color;

  /// Defaults to the raised card colour.
  final Color? background;
  final double size;
  final AsaasMotion? motion;
  final Duration delay;
  final bool idle;
  final Duration every;
  final Object? trigger;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: background ?? t.cardStrong,
        borderRadius: BorderRadius.circular(size * 0.36),
        border: background == null
            ? Border.all(color: t.hairline, width: 0)
            : null,
      ),
      child: AsaasAnimatedIcon(
        name,
        size: size * 0.5,
        color: color ?? t.accent,
        motion: motion,
        delay: delay,
        idle: idle,
        every: every,
        trigger: trigger,
        active: active,
      ),
    );
  }
}

/// Fades and rises into place once, after [delay]. Used for page sections and list rows.
/// In place at once under reduced motion.
class AsaasReveal extends StatefulWidget {
  const AsaasReveal({
    super.key,
    required this.child,
    this.delay = Duration.zero,
    this.distance = 16,
  });

  final Widget child;
  final Duration delay;
  final double distance;

  @override
  State<AsaasReveal> createState() => _AsaasRevealState();
}

class _AsaasRevealState extends State<AsaasReveal>
    with SingleTickerProviderStateMixin {
  late final AnimationController _progress = AnimationController.unbounded(
    vsync: this,
  );
  Timer? _timer;
  bool _started = false;

  static const _spring = SpringDescription(
    mass: 0.9,
    stiffness: 140,
    damping: 18,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (asaasReduceMotion(context)) {
      _timer?.cancel();
      _progress.value = 1;
      _started = true;
      return;
    }
    if (_started) return;
    _started = true;
    _timer = Timer(widget.delay, () {
      if (!mounted) return;
      _progress.animateWith(SpringSimulation(_spring, _progress.value, 1, 0));
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _progress,
      builder: (context, child) {
        final v = _progress.value;
        return Opacity(
          opacity: _keys(v, [0, .6, 1], [0, .9, 1]).clamp(0.0, 1.0),
          child: Transform.translate(
            offset: Offset(0, widget.distance * (1 - v)),
            child: child,
          ),
        );
      },
      child: widget.child,
    );
  }
}

/// Sinks a little under the finger and springs back, with a light haptic on tap.
/// Also focusable and activated by Enter or Space on a keyboard, with a gold ring while focused.
class AsaasPressScale extends StatefulWidget {
  const AsaasPressScale({
    super.key,
    required this.child,
    this.onTap,
    this.scaleTo = 0.965,
    this.haptics = true,
    this.borderRadius = const BorderRadius.all(Radius.circular(999)),
  });

  final Widget child;

  /// Null leaves it inert (disabled).
  final VoidCallback? onTap;
  final double scaleTo;
  final bool haptics;

  /// The shape of the focus ring.
  final BorderRadius borderRadius;

  @override
  State<AsaasPressScale> createState() => _AsaasPressScaleState();
}

class _AsaasPressScaleState extends State<AsaasPressScale>
    with SingleTickerProviderStateMixin {
  late final AnimationController _scale = AnimationController.unbounded(
    vsync: this,
    value: 1,
  );
  bool _focused = false;

  static const _spring = SpringDescription(
    mass: 0.6,
    stiffness: 320,
    damping: 14,
  );

  void _to(double target) {
    if (asaasReduceMotion(context)) return;
    _scale.animateWith(
      SpringSimulation(_spring, _scale.value, target, _scale.velocity),
    );
  }

  void _tap() {
    final onTap = widget.onTap;
    if (onTap == null) return;
    if (widget.haptics) HapticFeedback.lightImpact();
    onTap();
  }

  @override
  void dispose() {
    _scale.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onTap != null;
    return FocusableActionDetector(
      enabled: enabled,
      actions: <Type, Action<Intent>>{
        ActivateIntent: CallbackAction<ActivateIntent>(
          onInvoke: (_) {
            _tap();
            return null;
          },
        ),
      },
      onShowFocusHighlight: (value) => setState(() => _focused = value),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => _to(widget.scaleTo) : null,
        onTapUp: enabled ? (_) => _to(1) : null,
        onTapCancel: enabled ? () => _to(1) : null,
        onTap: enabled ? _tap : null,
        child: AnimatedBuilder(
          animation: _scale,
          builder: (context, child) =>
              Transform.scale(scale: _scale.value, child: child),
          child: DecoratedBox(
            position: DecorationPosition.foreground,
            decoration: BoxDecoration(
              borderRadius: widget.borderRadius,
              border: _focused
                  ? Border.all(color: context.asaas.accentFill, width: 2)
                  : null,
            ),
            child: widget.child,
          ),
        ),
      ),
    );
  }
}
