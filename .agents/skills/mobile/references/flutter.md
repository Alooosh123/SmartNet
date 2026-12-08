# Flutter Apps

How ASAAS builds phone apps with Flutter and Dart. The rules in `SKILL.md` apply; this file is the how.

## Commands

```bash
flutter create --org com.<company> --platforms android,ios <name>
flutter pub add <package>                        # never edit versions by hand without a reason
flutter pub get
dart format .                                    # and --set-exit-if-changed in checks
flutter analyze                                  # zero issues
flutter test                                     # unit and widget tests
flutter run                                      # on an emulator or a phone
flutter build apk --release --obfuscate --split-debug-info=build/symbols   # a test APK
flutter build appbundle --release --obfuscate --split-debug-info=build/symbols   # Google Play
```

## Start a new app

1. `flutter create --org com.<company> --platforms android,ios <name>`, then delete the counter example.
2. Add what the kit uses: `flutter pub add flutter_svg flutter_secure_storage http` and, in `pubspec.yaml`, `flutter_localizations: { sdk: flutter }`.
3. Copy `mobile/kit/flutter/lib/asaas_ui/` from the skills repo to `lib/asaas_ui/` and import `package:<app>/asaas_ui/asaas_ui.dart`.
4. Fonts: put the five official files into `assets/fonts/thmanyah/`, exactly as they come from https://font.thmanyah.com/, and add the `fonts:` block from the comment at the top of `asaas_ui.dart` to `pubspec.yaml`. Add `assets/fonts/thmanyah/*.otf` to `.gitignore`; a build machine gets the files from the team's private store before `flutter build`. Keep a short `assets/fonts/thmanyah/README.md` saying where they come from.
5. `main.dart` and `app.dart`: start from `mobile/kit/flutter/lib/main.dart`. It creates `AsaasThemeMode` and `AsaasLanguage`, awaits their `load()` before `runApp`, and gives `MaterialApp` `asaasTheme(Brightness.light)` and `asaasTheme(Brightness.dark)`, `themeMode`, `locale`, `supportedLocales` and `localizationsDelegates: asaasLocalizationsDelegates`. Create the app's one `AsaasApi(baseUrl: config.apiBase, lang: () => language.lang, onSignedOut: …)` there too. An Arabic-only app passes `supportedLocales: const [Locale('ar')]` and shows no language switch.
6. Configuration: one `lib/core/config.dart` reads `String.fromEnvironment('API_BASE', defaultValue: …)`, passed with `--dart-define=API_BASE=…`. Like everything in the app, it is public.
7. `analysis_options.yaml`: `flutter_lints` (or the team's stricter set) with `strict-casts` and `strict-raw-types`.

## Folders

```text
lib/
|-- main.dart            Start-up: load saved settings, configure the API, runApp.
|-- app.dart             MaterialApp, themes, locale, router.
|-- asaas_ui/            The kit (copied; the app owns it).
|-- core/                config.dart, router.dart, words.dart (the app's dictionary), shared helpers.
`-- features/<feature>/  One business capability:
    |-- data/                API calls, models with fromJson (snake_case stays here).
    |-- state/               Controllers (ChangeNotifier) or Cubits.
    `-- ui/                  Screens and widgets only this feature uses.
```

Add a `domain/` folder (entities, repository contracts, rules in plain Dart with no Flutter or HTTP imports) only when a feature carries real business rules, as the بيدر till does. A feature never imports another feature's `data/` or `ui/`; shared contracts move to `core/`. `asaas_ui/` and `core/` never import from `features/`.

## State and navigation

- Default: a `ChangeNotifier` controller per screen or flow, listened to with `ListenableBuilder`, created where the screen is built and disposed with it. No package needed.
- When several screens share state, or the project already uses it (أجّر لي does), use `flutter_bloc` Cubits. Pick one approach per app.
- `go_router` for apps with several sections, deep links or sign-in redirects; plain `Navigator` for a single flow.
- After every `await` in a widget, check `if (!context.mounted) return;` before navigating or showing a toast.

## Building screens with the kit

- `AsaasScreen` is the page frame (safe areas, scrolling body, footer above the keyboard and home indicator, optional pull-to-refresh) and `AsaasTopBar` its title bar with a back chevron that follows the direction.
- Text goes through `AsaasText` (Sans, with a weight), `AsaasTitle` (Serif Display, announced as a heading), `AsaasParagraph` (Serif Text) and `AsaasMuted`; never set `fontFamily` in a screen.
- Colours come from `context.asaas` (the `AsaasTokens` extension); sizes from `asaasTapSize`, `asaasMaxWidth` and `AsaasRadius` and `AsaasSpace`. Never `Color(0x…)` in a screen.
- Every data screen draws loading (`AsaasSkeleton` or `AsaasLoadingState`), error (`AsaasErrorState` with retry), empty (`AsaasEmptyState`) and data. Results go to `showAsaasToast`; short tasks over the page to `showAsaasSheet`.
- Controls: `AsaasButton` (`primary`, `secondary`, `ghost`, `danger`; `loading` disables it), `AsaasIconButton` (48×48 with a spoken label), `AsaasField` (label, hint, error, password eye; number fields take `asaasLatinDigitsFormatter`), `AsaasSegmented`, `AsaasStatusPill`, `AsaasCard`.
- Icons: `AsaasIcon(AsaasIconName.wallet, color: …)`; `AsaasAnimatedIcon` or `AsaasIconTile` where something should feel alive, with rising delays and different periods. `AsaasReveal` and `AsaasPressScale` for entrances and presses; all of them stand still when the phone asks for less motion.
- Long lists use `ListView.builder` or `SliverList`, not a column of every row.
- Lay out with `EdgeInsetsDirectional`, `AlignmentDirectional`, `BorderRadiusDirectional` and `PositionedDirectional`, never `left`/`right`.

## Language and direction

Flutter takes the direction from the `locale` of `MaterialApp`, so switching between Arabic and English is live: `AsaasLanguage.set(AsaasLang.en)` saves the choice and the app rebuilds. Interface words come from the app's dictionary (`core/words.dart`, Arabic and English maps keyed by an enum, like the kit's `AsaasKitText`) and the kit's own words (`kitText(context, AsaasKitText.retry)`, reworded with `setKitText`); text from the server is translated through the `X-Lang` header the kit's client sends. Formatters take the language: `formatMoney(1500, lang: context.asaasLang)`, `formatSigned(1500, AsaasFlow.incoming)`.

## Sign-in and data

- `AsaasApi` keeps the access token in memory and the refresh token in secure storage (`saveSession`, `clearSession`, `refreshSession`), refreshes once on a 401 (concurrent requests share the attempt), and ends the session only when the server refuses the refresh token. It sends `X-Lang`, times out after 15 seconds, and throws `AsaasApiException` with the server's `message` (status 0 when there is no connection). Create one for the app and pass it to the features' `data/` classes.
- The backend contract: `POST /auth/refresh` with `{"refresh_token": "…"}` answers `{"access_token": "…", "refresh_token": "…" or null}`; errors are `{"message": "…"}`.
- Creating an order or a payment sends an `Idempotency-Key` header with a fresh random id per attempt.
- Models parse JSON in `data/` and screens only see typed models.

## Testing

- Unit tests for formatters, models and controllers; the API client with `MockClient` from `package:http/testing.dart` and the kit's in-memory storage.
- Widget tests that pump screens inside the kit's theme in Arabic and English, at 360×640 with `textScaler` 1.3, and fail on overflow. See `mobile/kit/flutter/test/`.
- Without the font files, tests render with the fallback font: fine for layout, not for judging the look.

## Builds and releases

- Android signing: `android/key.properties` and the keystore stay out of git; `build.gradle` reads them. iOS signing stays in the team's Apple account.
- Release builds use `--obfuscate --split-debug-info`, keep the symbols for crash reports, and never ship with `debugPrint` noise or cleartext traffic.
- Bump `version: x.y.z+build` in `pubspec.yaml` for every store build. Never upload to a store unless asked.

## Pitfalls

- `BackdropFilter` behind a scrolling list costs frames; the kit uses opaque cards.
- A `Row` with text and no `Expanded`/`Flexible` overflows in Arabic first, because Arabic words are often wider; test at 360 wide with large text.
- An image or custom-drawn arrow does not mirror by itself; use the kit's chevrons, which follow `Directionality`.
- Some phones type Arabic-Indic digits; the kit's number fields and `latinDigits` turn them into Latin ones before parsing.
