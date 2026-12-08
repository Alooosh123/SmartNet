import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'icon_paths.dart';
import 'language.dart';
import 'motion.dart';
import 'theme.dart';
import 'tokens.dart';
import 'widgets.dart';

/// A page: safe areas, a scrolling column of [children] that rise into place one after another,
/// an optional pinned [top] (the top bar), and an optional [footer] (a save bar, a checkout bar) that stays
/// above the keyboard and the home indicator. Give [onRefresh] for pull-to-refresh.
class AsaasScreen extends StatelessWidget {
  const AsaasScreen({
    super.key,
    required this.children,
    this.top,
    this.footer,
    this.onRefresh,
    this.reveal = true,
    this.gap = 14,
    this.controller,
  });

  final List<Widget> children;
  final Widget? top;
  final Widget? footer;
  final RefreshCallback? onRefresh;

  /// Each child fades and rises a beat after the one above it.
  final bool reveal;
  final double gap;
  final ScrollController? controller;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final system =
        (t.isDark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark)
            .copyWith(
              statusBarColor: Colors.transparent,
              systemNavigationBarColor: t.bg,
              systemNavigationBarIconBrightness: t.isDark
                  ? Brightness.light
                  : Brightness.dark,
            );

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: system,
      child: Scaffold(
        backgroundColor: t.bg,
        resizeToAvoidBottomInset: true,
        body: SafeArea(
          bottom: false,
          child: LayoutBuilder(
            builder: (context, box) {
              // Content stops growing at asaasMaxWidth and stays centred on tablets.
              final side = math.max(
                AsaasSpace.lg,
                (box.maxWidth - asaasMaxWidth) / 2,
              );
              // Zero while the keyboard is up: the Scaffold has already lifted the body above it.
              final homeIndicator = MediaQuery.paddingOf(context).bottom;

              Widget list = ListView.separated(
                controller: controller,
                physics: onRefresh == null
                    ? null
                    : const AlwaysScrollableScrollPhysics(),
                keyboardDismissBehavior:
                    ScrollViewKeyboardDismissBehavior.onDrag,
                padding: EdgeInsetsDirectional.fromSTEB(
                  side,
                  AsaasSpace.sm,
                  side,
                  footer == null
                      ? AsaasSpace.xxl + homeIndicator
                      : AsaasSpace.lg,
                ),
                itemCount: children.length,
                separatorBuilder: (context, index) => SizedBox(height: gap),
                itemBuilder: (_, i) => reveal
                    ? AsaasReveal(
                        delay: Duration(milliseconds: math.min(i, 8) * 60),
                        child: children[i],
                      )
                    : children[i],
              );
              if (onRefresh != null) {
                list = RefreshIndicator(
                  onRefresh: onRefresh!,
                  color: t.accentFill,
                  backgroundColor: t.cardStrong,
                  child: list,
                );
              }

              return Column(
                children: [
                  if (top != null)
                    Padding(
                      padding: EdgeInsetsDirectional.fromSTEB(side, 4, side, 0),
                      child: top,
                    ),
                  Expanded(child: list),
                  if (footer != null)
                    Padding(
                      padding: EdgeInsetsDirectional.fromSTEB(
                        side,
                        AsaasSpace.sm,
                        side,
                        AsaasSpace.md + homeIndicator,
                      ),
                      child: AsaasReveal(
                        delay: const Duration(milliseconds: 260),
                        distance: 30,
                        child: footer!,
                      ),
                    ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

/// The top of a page: a back button that points the way back in the reading direction, the title and an
/// optional line under it, and [actions] at the end.
///
/// [back] null shows the back button when [onBack] is given or the page can be popped.
class AsaasTopBar extends StatelessWidget {
  const AsaasTopBar({
    super.key,
    required this.title,
    this.sub,
    this.back,
    this.onBack,
    this.actions = const [],
  });

  final String title;
  final String? sub;
  final bool? back;

  /// Defaults to popping the page.
  final VoidCallback? onBack;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    final showBack =
        back ?? (onBack != null || (ModalRoute.of(context)?.canPop ?? false));
    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: 60),
      child: Padding(
        padding: const EdgeInsetsDirectional.symmetric(vertical: 6),
        child: Row(
          spacing: 10,
          children: [
            if (showBack)
              AsaasIconButton(
                // Drawn for Arabic, where back points right; it mirrors itself left to right.
                icon: AsaasIconName.chevronRight,
                label: kitText(context, AsaasKitText.back),
                onPressed: onBack ?? () => Navigator.maybePop(context),
              ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  AsaasTitle(title, size: 20, maxLines: 2),
                  if (sub != null) AsaasMuted(sub!, size: 12.5, maxLines: 2),
                ],
              ),
            ),
            ...actions,
          ],
        ),
      ),
    );
  }
}

/// A bottom sheet with a title and a close button. It rides above the keyboard and scrolls when tall.
Future<T?> showAsaasSheet<T>(
  BuildContext context, {
  required String title,
  required WidgetBuilder builder,
}) {
  final t = context.asaas;
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: t.bg,
    barrierColor: t.overlay,
    barrierLabel: kitText(context, AsaasKitText.close),
    constraints: const BoxConstraints(maxWidth: 640),
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(AsaasRadius.xl)),
    ),
    builder: (sheetContext) =>
        _AsaasSheet(title: title, child: builder(sheetContext)),
  );
}

class _AsaasSheet extends StatelessWidget {
  const _AsaasSheet({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final media = MediaQuery.of(context);
    final keyboard = media.viewInsets.bottom;
    final bottom = keyboard > 0 ? keyboard : media.padding.bottom;
    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: media.size.height * 0.88),
      child: Padding(
        padding: EdgeInsetsDirectional.fromSTEB(18, 10, 18, bottom + 18),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(
                  color: t.hairline,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: AsaasSpace.sm),
            Row(
              spacing: AsaasSpace.sm,
              children: [
                Expanded(child: AsaasTitle(title, size: 19)),
                AsaasIconButton(
                  icon: AsaasIconName.close,
                  label: kitText(context, AsaasKitText.close),
                  onPressed: () => Navigator.pop(context),
                ),
              ],
            ),
            const SizedBox(height: AsaasSpace.md),
            Flexible(
              child: SingleChildScrollView(
                keyboardDismissBehavior:
                    ScrollViewKeyboardDismissBehavior.onDrag,
                child: child,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
