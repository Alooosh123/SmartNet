import 'package:asaas_mobile_kit/asaas_ui/asaas_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

Widget app(
  Widget child, {
  AsaasLang lang = AsaasLang.ar,
  Brightness brightness = Brightness.light,
}) => MaterialApp(
  locale: lang.locale,
  supportedLocales: AsaasLanguage.supportedLocales,
  localizationsDelegates: asaasLocalizationsDelegates,
  theme: asaasTheme(brightness),
  home: Scaffold(body: child),
);

void main() {
  group('tokens and theme', () {
    test('the theme carries the tokens of its brightness', () {
      expect(
        asaasTheme(Brightness.light).extension<AsaasTokens>(),
        AsaasTokens.light,
      );
      expect(
        asaasTheme(Brightness.dark).extension<AsaasTokens>(),
        AsaasTokens.dark,
      );
      expect(
        asaasTheme(Brightness.dark).scaffoldBackgroundColor,
        const Color(0xFF141111),
      );
      expect(
        asaasTheme(Brightness.light).textTheme.headlineMedium!.fontFamily,
        AsaasFonts.display,
      );
      expect(
        asaasTheme(Brightness.light).textTheme.bodyLarge!.fontFamily,
        AsaasFonts.sans,
      );
    });

    test('lerp and copyWith', () {
      final halfway = AsaasTokens.light.lerp(AsaasTokens.dark, 0.5);
      expect(
        halfway.bg,
        Color.lerp(AsaasTokens.light.bg, AsaasTokens.dark.bg, 0.5),
      );
      expect(
        AsaasTokens.light.lerp(AsaasTokens.dark, 1).text,
        AsaasTokens.dark.text,
      );
      expect(AsaasTokens.light.copyWith(accent: Colors.red).accent, Colors.red);
      expect(AsaasTokens.light.copyWith().card, AsaasTokens.light.card);
    });

    test('the web values, exactly', () {
      expect(AsaasTokens.light.text2, const Color.fromRGBO(34, 31, 31, 0.7));
      expect(AsaasTokens.dark.accent, const Color(0xFFD8B36F));
      expect(AsaasRadius.lg, 22);
      expect(asaasTapSize, 48);
    });
  });

  group('settings kept in secure storage', () {
    test('theme: light until switched, then remembered', () async {
      final storage = AsaasSecureStorage.memory();
      final mode = AsaasThemeMode(storage: storage);
      await mode.load();
      expect(mode.themeMode, ThemeMode.light);
      await mode.toggle();
      expect(mode.isDark, isTrue);
      expect(await storage.get(AsaasThemeMode.storageKey), 'dark');

      final next = AsaasThemeMode(storage: storage);
      var notified = 0;
      next.addListener(() => notified++);
      await next.load();
      expect(next.brightness, Brightness.dark);
      expect(notified, 1);
    });

    test('language: Arabic until switched, then remembered', () async {
      final storage = AsaasSecureStorage.memory();
      final language = AsaasLanguage(storage: storage);
      expect(language.isRtl, isTrue);
      expect(language.locale, const Locale('ar'));
      await language.set(AsaasLang.en);
      expect(language.textDirection, TextDirection.ltr);

      final next = AsaasLanguage(storage: storage);
      await next.load();
      expect(next.lang, AsaasLang.en);
    });
  });

  group('kit words', () {
    tearDown(resetKitText);

    test('every word exists in both languages', () {
      for (final key in AsaasKitText.values) {
        expect(kitTextIn(AsaasLang.ar, key), isNotEmpty);
        expect(kitTextIn(AsaasLang.en, key), isNotEmpty);
      }
      expect(kitTextIn(AsaasLang.ar, AsaasKitText.retry), 'إعادة المحاولة');
      expect(kitTextIn(AsaasLang.en, AsaasKitText.statusUnpaid), 'Unpaid');
    });

    test('apps can reword them', () {
      setKitText(AsaasLang.ar, {AsaasKitText.retry: 'حاول مرة أخرى'});
      expect(kitTextIn(AsaasLang.ar, AsaasKitText.retry), 'حاول مرة أخرى');
    });

    testWidgets('kitText follows the app locale', (tester) async {
      late String word;
      await tester.pumpWidget(
        app(
          Builder(
            builder: (context) {
              word = kitText(context, AsaasKitText.close);
              return const SizedBox();
            },
          ),
          lang: AsaasLang.en,
        ),
      );
      expect(word, 'Close');
    });
  });

  testWidgets('all ${AsaasIconName.values.length} icons parse and draw', (
    tester,
  ) async {
    await tester.pumpWidget(
      app(
        SingleChildScrollView(
          child: Wrap(
            children: [
              for (final name in AsaasIconName.values)
                AsaasIcon(name, size: 24),
            ],
          ),
        ),
      ),
    );
    await tester.pump();
    expect(tester.takeException(), isNull);
    expect(asaasIconMarkup.length, AsaasIconName.values.length);
    for (final name in AsaasIconName.values) {
      expect(asaasIconSvg(name), startsWith('<svg '));
    }
  });

  testWidgets('an icon is left out of semantics unless it has a label', (
    tester,
  ) async {
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(
      app(
        const Row(
          children: [
            AsaasIcon(AsaasIconName.bell),
            AsaasIcon(AsaasIconName.wallet, semanticLabel: 'المحفظة'),
          ],
        ),
      ),
    );
    await tester.pump();
    expect(find.bySemanticsLabel('المحفظة'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('status pills say their state in words', (tester) async {
    await tester.pumpWidget(
      app(
        const Column(
          children: [
            AsaasStatusPill(AsaasStatus.paid),
            AsaasStatusPill(AsaasStatus.partial),
            AsaasStatusPill(AsaasStatus.unpaid),
          ],
        ),
        lang: AsaasLang.en,
      ),
    );
    expect(find.text('Paid'), findsOneWidget);
    expect(find.text('Partial'), findsOneWidget);
    expect(find.text('Unpaid'), findsOneWidget);
    expect(find.byType(AsaasIcon), findsNWidgets(3));
  });

  testWidgets(
    'a field is named by its label, shows its error and toggles a password',
    (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        app(
          const AsaasField(
            label: 'Password',
            error: 'Too short',
            password: true,
          ),
          lang: AsaasLang.en,
        ),
      );
      await tester.pump();

      expect(
        tester.getSemantics(find.byType(TextField)),
        isSemantics(label: 'Password', isTextField: true),
      );
      expect(
        tester.getSemantics(find.text('Too short')),
        isSemantics(label: 'Too short', isLiveRegion: true),
      );
      expect(
        tester.widget<TextField>(find.byType(TextField)).obscureText,
        isTrue,
      );

      await tester.tap(find.bySemanticsLabel('Show password'));
      await tester.pump();
      expect(
        tester.widget<TextField>(find.byType(TextField)).obscureText,
        isFalse,
      );
      expect(find.bySemanticsLabel('Hide password'), findsOneWidget);
      handle.dispose();
    },
  );

  testWidgets('a loading button is disabled', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      app(
        Center(
          child: AsaasButton(
            label: 'Save',
            loading: true,
            onPressed: () => taps++,
          ),
        ),
      ),
    );
    final handle = tester.ensureSemantics();
    await tester.tap(find.text('Save'));
    await tester.pump();
    expect(taps, 0);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    expect(
      tester.getSemantics(find.byType(AsaasButton)),
      isSemantics(
        label: 'Save',
        value: 'جارٍ التحميل',
        isButton: true,
        hasEnabledState: true,
        isEnabled: false,
      ),
    );
    handle.dispose();
  });

  testWidgets('the error state shows the server message and retries', (
    tester,
  ) async {
    var retries = 0;
    await tester.pumpWidget(
      app(
        SingleChildScrollView(
          child: AsaasErrorState(
            error: const AsaasApiException('الخادم مشغول', 503),
            onRetry: () => retries++,
          ),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('الخادم مشغول'), findsOneWidget);
    expect(find.text('تعذر تحميل البيانات'), findsOneWidget);
    await tester.tap(find.text('إعادة المحاولة'));
    expect(retries, 1);
  });

  testWidgets('sheet and toast', (tester) async {
    await tester.pumpWidget(
      app(
        Builder(
          builder: (context) => Column(
            children: [
              AsaasButton(
                label: 'sheet',
                onPressed: () => showAsaasSheet<void>(
                  context,
                  title: 'نافذة',
                  builder: (_) => const Text('محتوى'),
                ),
              ),
              AsaasButton(
                label: 'toast',
                onPressed: () => showAsaasToast(context, 'تم الحفظ'),
              ),
            ],
          ),
        ),
      ),
    );
    Future<void> frames(int count) async {
      for (var i = 0; i < count; i++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
    }

    await tester.tap(find.text('toast'));
    await frames(4);
    expect(find.text('تم الحفظ'), findsOneWidget);
    await frames(30);
    expect(find.text('تم الحفظ'), findsNothing);

    await tester.tap(find.text('sheet'));
    await frames(10);
    expect(find.text('محتوى'), findsOneWidget);
    await tester.tap(
      find.byWidgetPredicate(
        (w) => w is AsaasIcon && w.name == AsaasIconName.close,
      ),
    );
    await frames(10);
    expect(find.text('محتوى'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('an animated icon moves, and stays still under reduced motion', (
    tester,
  ) async {
    Matrix4 bellTransform() => tester
        .widget<Transform>(
          find
              .descendant(
                of: find.byType(AsaasAnimatedIcon),
                matching: find.byType(Transform),
              )
              .first,
        )
        .transform;

    await tester.pumpWidget(
      app(const Center(child: AsaasAnimatedIcon(AsaasIconName.bell))),
    );
    // The first frames load the localizations; then the bell plays once.
    var moved = false;
    for (var i = 0; i < 10 && !moved; i++) {
      await tester.pump(const Duration(milliseconds: 50));
      moved =
          find.byType(AsaasAnimatedIcon).evaluate().isNotEmpty &&
          !bellTransform().isIdentity();
    }
    expect(moved, isTrue, reason: 'the bell swings when it appears');
    await tester.pump(const Duration(seconds: 1));

    tester.platformDispatcher.accessibilityFeaturesTestValue =
        const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await tester.pumpWidget(
      app(
        const Center(child: AsaasAnimatedIcon(AsaasIconName.bell, idle: true)),
      ),
    );
    await tester.pumpWidget(app(const SizedBox()));
    await tester.pumpWidget(
      app(
        const Center(child: AsaasAnimatedIcon(AsaasIconName.bell, idle: true)),
      ),
    );
    for (var i = 0; i < 6; i++) {
      await tester.pump(const Duration(milliseconds: 100));
      expect(bellTransform().isIdentity(), isTrue);
    }
  });
}
