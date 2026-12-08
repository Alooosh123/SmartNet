import 'dart:async';

import 'package:flutter/material.dart';

import 'asaas_ui/asaas_ui.dart';

/// A small demo of the kit: one screen with most of its pieces, switchable between Arabic and English,
/// light and dark.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final themeMode = AsaasThemeMode();
  final language = AsaasLanguage();
  // Read the saved choices first, so the first frame is already in the right language and colours.
  await Future.wait([themeMode.load(), language.load()]);
  runApp(AsaasDemoApp(themeMode: themeMode, language: language));
}

class AsaasDemoApp extends StatelessWidget {
  const AsaasDemoApp({
    super.key,
    required this.themeMode,
    required this.language,
  });

  final AsaasThemeMode themeMode;
  final AsaasLanguage language;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([themeMode, language]),
      builder: (context, _) => MaterialApp(
        title: 'Asaas',
        debugShowCheckedModeBanner: false,
        // The locale alone flips the whole app between right to left and left to right, live.
        locale: language.locale,
        supportedLocales: AsaasLanguage.supportedLocales,
        localizationsDelegates: asaasLocalizationsDelegates,
        theme: asaasTheme(Brightness.light),
        darkTheme: asaasTheme(Brightness.dark),
        themeMode: themeMode.themeMode,
        home: DemoScreen(themeMode: themeMode, language: language),
      ),
    );
  }
}

/// The demo's own words; an app keeps its strings in its own files.
const Map<String, (String, String)> _words = {
  'title': ('صندوق العائلة', 'Family fund'),
  'updated': ('آخر تحديث', 'Updated'),
  'notifications': ('الإشعارات', 'Notifications'),
  'balance': ('الرصيد', 'Balance'),
  'thisMonth': ('هذا الشهر', 'This month'),
  'members': ('اشتراكات الأعضاء', 'Member contributions'),
  'quick': ('اختصارات', 'Shortcuts'),
  'amount': ('المبلغ', 'Amount'),
  'amountHint': ('بالريال اليمني، أرقام فقط', 'In Yemeni rials, digits only'),
  'amountMissing': ('اكتب المبلغ أولاً', 'Enter the amount first'),
  'password': ('كلمة المرور', 'Password'),
  'saved': ('تم حفظ الدفعة', 'Payment saved'),
  'delete': ('حذف', 'Delete'),
  'more': ('المزيد', 'More'),
  'share': ('مشاركة', 'Share'),
  'edit': ('تعديل', 'Edit'),
  'language': ('اللغة', 'Language'),
  'look': ('المظهر', 'Appearance'),
  'light': ('فاتح', 'Light'),
  'dark': ('داكن', 'Dark'),
  'loadingCard': ('قيد التحميل', 'Loading'),
  'emptyTitle': ('لا توجد دفعات بعد', 'No payments yet'),
  'emptyBody': (
    'سجّل أول دفعة وستظهر هنا مع حالتها.',
    'Record the first payment and it shows up here.',
  ),
  'addPayment': ('إضافة دفعة', 'Add a payment'),
  'note': ('ملاحظة', 'Note'),
  'retried': ('جارٍ إعادة المحاولة', 'Trying again'),
};

String _w(BuildContext context, String key) {
  final pair = _words[key]!;
  return context.asaasLang == AsaasLang.en ? pair.$2 : pair.$1;
}

class DemoScreen extends StatefulWidget {
  const DemoScreen({
    super.key,
    required this.themeMode,
    required this.language,
    this.now,
  });

  final AsaasThemeMode themeMode;
  final AsaasLanguage language;

  /// Fixed in tests and screenshots.
  final DateTime? now;

  @override
  State<DemoScreen> createState() => _DemoScreenState();
}

class _DemoScreenState extends State<DemoScreen> {
  final _amount = TextEditingController();
  String? _amountError;
  bool _saving = false;

  @override
  void dispose() {
    _amount.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_amount.text.trim().isEmpty) {
      setState(() => _amountError = _w(context, 'amountMissing'));
      return;
    }
    setState(() {
      _amountError = null;
      _saving = true;
    });
    await Future<void>.delayed(const Duration(milliseconds: 1200));
    if (!mounted || !context.mounted) return;
    setState(() => _saving = false);
    showAsaasToast(context, _w(context, 'saved'));
  }

  void _openSheet() {
    showAsaasSheet<void>(
      context,
      title: _w(context, 'addPayment'),
      builder: (sheetContext) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AsaasSpace.md,
        children: [
          AsaasField(
            label: _w(sheetContext, 'amount'),
            placeholder: '0',
            keyboardType: TextInputType.number,
            inputFormatters: [asaasLatinDigitsFormatter],
          ),
          AsaasField(label: _w(sheetContext, 'note'), maxLines: 3),
          AsaasButton(
            label: kitText(sheetContext, AsaasKitText.save),
            icon: AsaasIconName.check,
            expand: true,
            onPressed: () => Navigator.pop(sheetContext),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = context.asaas;
    final lang = context.asaasLang;
    final now = widget.now ?? DateTime.now();

    return AsaasScreen(
      onRefresh: () => Future<void>.delayed(const Duration(milliseconds: 800)),
      top: AsaasTopBar(
        title: _w(context, 'title'),
        sub:
            '${formatDay(now, lang: lang, now: now)} · ${_w(context, 'updated')} ${formatTime(now, lang: lang)}',
        back: true,
        actions: [
          AsaasIconButton(
            icon: AsaasIconName.bell,
            label: _w(context, 'notifications'),
            onPressed: () =>
                showAsaasToast(context, _w(context, 'notifications')),
          ),
        ],
      ),
      footer: AsaasButton(
        label: _saving
            ? kitText(context, AsaasKitText.saving)
            : kitText(context, AsaasKitText.save),
        icon: AsaasIconName.check,
        loading: _saving,
        expand: true,
        onPressed: _save,
      ),
      children: [
        AsaasCard(
          strong: true,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: AsaasSpace.xs,
            children: [
              AsaasMuted(_w(context, 'balance')),
              AsaasText(
                formatMoney(1250000, lang: lang),
                size: 30,
                weight: FontWeight.w700,
              ),
              Wrap(
                spacing: AsaasSpace.md,
                runSpacing: AsaasSpace.xs,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  AsaasText(
                    formatSigned(25000, AsaasFlow.incoming),
                    weight: FontWeight.w700,
                    color: t.paid,
                  ),
                  AsaasText(
                    formatSigned(4800.5, AsaasFlow.outgoing),
                    weight: FontWeight.w700,
                    color: t.unpaid,
                  ),
                  AsaasMuted(_w(context, 'thisMonth')),
                ],
              ),
            ],
          ),
        ),
        AsaasCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: AsaasSpace.md,
            children: [
              AsaasTitle(_w(context, 'members'), size: 17),
              const Wrap(
                spacing: AsaasSpace.sm,
                runSpacing: AsaasSpace.sm,
                children: [
                  AsaasStatusPill(AsaasStatus.paid),
                  AsaasStatusPill(AsaasStatus.partial),
                  AsaasStatusPill(AsaasStatus.unpaid),
                ],
              ),
            ],
          ),
        ),
        AsaasCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: AsaasSpace.md,
            children: [
              AsaasTitle(_w(context, 'quick'), size: 17),
              Wrap(
                spacing: AsaasSpace.md,
                runSpacing: AsaasSpace.md,
                children: [
                  for (final (i, name) in const [
                    AsaasIconName.wallet,
                    AsaasIconName.bell,
                    AsaasIconName.pin,
                    AsaasIconName.sun,
                    AsaasIconName.checkCircle,
                    AsaasIconName.edit,
                  ].indexed)
                    AsaasIconTile(
                      name,
                      idle: true,
                      delay: Duration(milliseconds: 200 + i * 120),
                    ),
                ],
              ),
            ],
          ),
        ),
        AsaasCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: AsaasSpace.lg,
            children: [
              AsaasField(
                label: _w(context, 'amount'),
                hint: _w(context, 'amountHint'),
                error: _amountError,
                placeholder: '0',
                controller: _amount,
                icon: AsaasIconName.wallet,
                keyboardType: TextInputType.number,
                inputFormatters: [asaasLatinDigitsFormatter],
                onChanged: (_) {
                  if (_amountError != null) setState(() => _amountError = null);
                },
              ),
              AsaasField(
                label: _w(context, 'password'),
                password: true,
                autofillHints: const [AutofillHints.password],
              ),
            ],
          ),
        ),
        Wrap(
          spacing: AsaasSpace.sm,
          runSpacing: AsaasSpace.sm,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            AsaasButton(
              label: kitText(context, AsaasKitText.cancel),
              variant: AsaasButtonVariant.secondary,
              onPressed: () => _amount.clear(),
            ),
            AsaasButton(
              label: _w(context, 'more'),
              variant: AsaasButtonVariant.ghost,
              onPressed: () {},
            ),
            AsaasButton(
              label: _w(context, 'delete'),
              icon: AsaasIconName.trash,
              variant: AsaasButtonVariant.danger,
              onPressed: () {},
            ),
            AsaasIconButton(
              icon: AsaasIconName.share,
              label: _w(context, 'share'),
              onPressed: () {},
            ),
            AsaasIconButton(
              icon: AsaasIconName.edit,
              label: _w(context, 'edit'),
              onPressed: () {},
            ),
          ],
        ),
        AsaasSegmented<AsaasLang>(
          label: _w(context, 'language'),
          value: widget.language.lang,
          segments: const [
            AsaasSegment(AsaasLang.ar, 'العربية', icon: AsaasIconName.language),
            AsaasSegment(AsaasLang.en, 'English', icon: AsaasIconName.globe),
          ],
          onChanged: widget.language.set,
        ),
        AsaasSegmented<Brightness>(
          label: _w(context, 'look'),
          value: widget.themeMode.brightness,
          segments: [
            AsaasSegment(
              Brightness.light,
              _w(context, 'light'),
              icon: AsaasIconName.sun,
            ),
            AsaasSegment(
              Brightness.dark,
              _w(context, 'dark'),
              icon: AsaasIconName.moon,
            ),
          ],
          onChanged: widget.themeMode.set,
        ),
        AsaasCard(
          child: Semantics(
            label: _w(context, 'loadingCard'),
            child: const Row(
              spacing: AsaasSpace.md,
              children: [
                AsaasSkeleton(height: 42, round: true),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: AsaasSpace.sm,
                    children: [
                      AsaasSkeleton(height: 12),
                      AsaasSkeleton(width: 120, height: 10),
                    ],
                  ),
                ),
                AsaasSkeleton(width: 56, height: 22, radius: AsaasRadius.pill),
              ],
            ),
          ),
        ),
        AsaasCard(
          child: AsaasEmptyState(
            title: _w(context, 'emptyTitle'),
            body: _w(context, 'emptyBody'),
            icon: AsaasIconName.receipt,
            action: AsaasButton(
              label: _w(context, 'addPayment'),
              icon: AsaasIconName.plus,
              onPressed: _openSheet,
            ),
          ),
        ),
        AsaasCard(
          child: AsaasErrorState(
            error: AsaasApiException(kitText(context, AsaasKitText.offline), 0),
            onRetry: () => showAsaasToast(
              context,
              _w(context, 'retried'),
              tone: AsaasToastTone.error,
            ),
          ),
        ),
        const AsaasLoadingState(),
      ],
    );
  }
}
