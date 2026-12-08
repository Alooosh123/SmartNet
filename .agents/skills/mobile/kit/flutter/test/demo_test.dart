import 'package:asaas_mobile_kit/asaas_ui/asaas_ui.dart';
import 'package:asaas_mobile_kit/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

/// A small phone (360×640) with the text enlarged to 130 %.
void usePhone(WidgetTester tester) {
  tester.view.physicalSize = const Size(1080, 1920);
  tester.view.devicePixelRatio = 3;
  tester.platformDispatcher.textScaleFactorTestValue = 1.3;
  addTearDown(tester.view.reset);
  addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
}

Future<void> pumpDemo(
  WidgetTester tester,
  AsaasLang lang,
  Brightness brightness,
  AsaasSecureStorage storage,
) async {
  await tester.pumpWidget(
    AsaasDemoApp(
      themeMode: AsaasThemeMode(storage: storage, initial: brightness),
      language: AsaasLanguage(storage: storage, initial: lang),
    ),
  );
  await settle(tester);
}

/// Lets timers fire and animations run for a while, one frame every 100 ms (the page never fully settles:
/// skeletons pulse and the loader turns).
Future<void> settle(WidgetTester tester, [int frames = 12]) async {
  for (var i = 0; i < frames; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

/// Scrolls [target] to the middle of the page's visible part (between the pinned top bar and footer),
/// once it has risen into place.
Future<void> reveal(WidgetTester tester, Finder target) async {
  await tester.scrollUntilVisible(target, 200, scrollable: page);
  await settle(tester);
  await Scrollable.ensureVisible(tester.element(target), alignment: 0.5);
  await settle(tester, 3);
}

/// The page's own scroll view (text fields have a horizontal one inside).
final Finder page = find
    .byWidgetPredicate(
      (w) => w is Scrollable && w.axisDirection == AxisDirection.down,
    )
    .first;

final Finder backChevron = find.byWidgetPredicate(
  (w) => w is AsaasIcon && w.name == AsaasIconName.chevronRight,
);

void expectTapTargets(WidgetTester tester) {
  for (final type in [AsaasButton, AsaasIconButton, AsaasSegmented]) {
    final found = find.byType(type, skipOffstage: false);
    for (var i = 0; i < found.evaluate().length; i++) {
      final size = tester.getSize(found.at(i));
      expect(
        size.height,
        greaterThanOrEqualTo(asaasTapSize),
        reason: '$type #$i is $size',
      );
      expect(
        size.width,
        greaterThanOrEqualTo(asaasTapSize),
        reason: '$type #$i is $size',
      );
    }
  }
}

void expectBackChevron(WidgetTester tester, TextDirection direction) {
  expect(backChevron, findsOneWidget);
  final flips = find.descendant(
    of: backChevron,
    matching: find.byType(Transform),
  );
  final center = tester.getCenter(backChevron);
  if (direction == TextDirection.rtl) {
    // Drawn for Arabic: points right, at the right-hand start of the bar.
    expect(flips, findsNothing);
    expect(center.dx, greaterThan(180));
  } else {
    // Mirrored: points left, at the left-hand start of the bar.
    expect(flips, findsOneWidget);
    expect(tester.widget<Transform>(flips).transform.storage.first, -1);
    expect(center.dx, lessThan(180));
  }
}

void main() {
  for (final lang in AsaasLang.values) {
    for (final brightness in Brightness.values) {
      testWidgets(
        'demo screen, ${lang.name} ${brightness.name}, 360x640 at text x1.3',
        (tester) async {
          usePhone(tester);
          await pumpDemo(tester, lang, brightness, AsaasSecureStorage.memory());
          expect(tester.takeException(), isNull);

          final context = tester.element(find.byType(DemoScreen));
          expect(Directionality.of(context), lang.textDirection);
          expect(Theme.of(context).brightness, brightness);
          expect(context.asaas, AsaasTokens.of(brightness));
          expect(
            find.textContaining(lang == AsaasLang.en ? 'YER' : 'ر.ي'),
            findsOneWidget,
          );

          expectBackChevron(tester, lang.textDirection);

          // Walk down the whole page: every section is built, nothing overflows, every target is big enough.
          final position = tester.state<ScrollableState>(page).position;
          for (var step = 0; step < 40; step++) {
            expectTapTargets(tester);
            expect(tester.takeException(), isNull);
            if (position.pixels >= position.maxScrollExtent) break;
            position.jumpTo(
              (position.pixels + 250).clamp(0, position.maxScrollExtent),
            );
            await settle(tester, 4);
          }
          expect(position.pixels, position.maxScrollExtent);
          expect(find.byType(AsaasLoadingState), findsOneWidget);
          expect(tester.takeException(), isNull);
        },
      );
    }
  }

  testWidgets(
    'switching the language flips the direction live and is remembered',
    (tester) async {
      usePhone(tester);
      final storage = AsaasSecureStorage.memory();
      await pumpDemo(tester, AsaasLang.ar, Brightness.light, storage);
      expectBackChevron(tester, TextDirection.rtl);

      await reveal(tester, find.text('English'));
      await tester.tap(find.text('English'));
      await settle(tester);

      expect(
        Directionality.of(tester.element(find.byType(DemoScreen))),
        TextDirection.ltr,
      );
      expect(await storage.get(AsaasLanguage.storageKey), 'en');
      expectBackChevron(tester, TextDirection.ltr);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('switching the theme is remembered', (tester) async {
    usePhone(tester);
    final storage = AsaasSecureStorage.memory();
    await pumpDemo(tester, AsaasLang.en, Brightness.light, storage);

    await reveal(tester, find.text('Dark'));
    await tester.tap(find.text('Dark'));
    await settle(tester);

    expect(
      Theme.of(tester.element(find.byType(DemoScreen))).brightness,
      Brightness.dark,
    );
    expect(await storage.get(AsaasThemeMode.storageKey), 'dark');
  });

  testWidgets('save without an amount shows the error under the field', (
    tester,
  ) async {
    usePhone(tester);
    await pumpDemo(
      tester,
      AsaasLang.ar,
      Brightness.light,
      AsaasSecureStorage.memory(),
    );

    await tester.tap(find.text(kitTextIn(AsaasLang.ar, AsaasKitText.save)));
    await settle(tester, 3);
    // The field is further down the page; the error waits there under it.
    await tester.scrollUntilVisible(
      find.text('اكتب المبلغ أولاً'),
      200,
      scrollable: page,
    );
    expect(find.text('اكتب المبلغ أولاً'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
