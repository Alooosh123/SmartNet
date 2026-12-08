import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'icon_paths.dart';
import 'theme.dart';

/// Icons that point along the reading direction. They are drawn for Arabic (chevronLeft = "forward")
/// and mirror themselves when the app runs left to right.
const Set<AsaasIconName> asaasDirectionalIcons = {
  AsaasIconName.chevronLeft,
  AsaasIconName.chevronRight,
};

final Map<AsaasIconName, String> _documents = {};

/// The whole SVG for one icon. The markup is the same for every colour (black strokes, recoloured
/// by a colour filter when drawn), so flutter_svg parses each icon once.
String asaasIconSvg(AsaasIconName name) => _documents.putIfAbsent(
  name,
  () =>
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" '
      'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${asaasIconMarkup[name]!}</svg>',
);

/// A line icon from the kit set (the same 1.75 stroke, round-capped icons as the web kit).
///
/// Decorative by default (left out of the accessibility tree); give [semanticLabel] when the icon is the
/// only thing that says what something means.
class AsaasIcon extends StatelessWidget {
  const AsaasIcon(
    this.name, {
    super.key,
    this.size = 22,
    this.color,
    this.semanticLabel,
  });

  final AsaasIconName name;
  final double size;

  /// Defaults to the surrounding [IconTheme], then the theme's text colour.
  final Color? color;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final color =
        this.color ?? IconTheme.of(context).color ?? context.asaas.text;
    Widget icon = SvgPicture.string(
      asaasIconSvg(name),
      width: size,
      height: size,
      colorFilter: ColorFilter.mode(color, BlendMode.srcIn),
      semanticsLabel: semanticLabel,
      excludeFromSemantics: semanticLabel == null,
    );
    if (asaasDirectionalIcons.contains(name) &&
        Directionality.of(context) == TextDirection.ltr) {
      icon = Transform.flip(flipX: true, child: icon);
    }
    return icon;
  }
}
