---
name: mobile
description: Design, create, extend or review ASAAS phone apps for Android and iOS, in Arabic right-to-left with an optional English version, using Expo (React Native and TypeScript) by default or Flutter. Use for a new mobile app, screens and navigation, sign-in and tokens, API calls and offline data, the Asaas look on phones (Thmanyah fonts, brand tokens, icons that move), translation and RTL, test and store builds, or a mobile code or security review. Brings a tested UI kit for each stack.
---

# Mobile Foundation

This foundation is owned by the ASAAS mobile team. It is drawn from the team's shipped apps: اطبع لي, سراج and uniweb (Expo), and أجّر لي and the بيدر till (Flutter).

## Goal

Build phone apps that read naturally in Arabic from the first frame (and in English when asked), look like the rest of Asaas, keep people's data safe on the device, and stay simple enough for any developer or AI agent to extend.

## Start With Context

1. Read the repository's instructions (`AGENTS.md`, `README.md`, decision notes) and its existing screens.
2. Inspect `package.json` and `app.json`/`app.config.*` (Expo) or `pubspec.yaml` (Flutter), the folder layout, navigation, the API client, and where tokens are stored.
3. Keep what the project already uses (state library, router, folder style) unless the user asks for a change. Never move an app from one stack to the other.
4. Ask before adding a native module, a permission, a background task, or a paid service.

## Choosing The Stack

- **Expo is the default.** It shares TypeScript, the icon set and the patterns of the web kit (`asaas-ui`), runs a web preview for quick layout checks, and ships fixes over the air. Three of the team's five apps use it.
- **Choose Flutter** when the project already is Flutter, when the people who will maintain it write Dart, or when the app is mostly custom drawing or device work running offline (a till, a kiosk).
- One app, one stack. The two kits have the same pieces under the same names, so a design reads the same on both.

Then read the stack's reference before writing code: [references/expo.md](references/expo.md) or [references/flutter.md](references/flutter.md).

## New Project Intake

Make sure the user has described what the app does. Establish:

- Who uses it, Android, iOS or both, and whether it is Arabic only or Arabic and English.
- The main things people do (features), the screens, and the one main action on each screen.
- Where data comes from: an ASAAS FastAPI backend (the `backend` skill), another API, or the phone alone.
- Sign-in, and whether the app needs notifications, location, the camera, files, biometrics or deep links.
- How it reaches people: test APKs, Google Play, the App Store.

Ask only what changes the architecture, the permissions or the scope; for a prototype, state your assumptions and keep them easy to change.

## The Kit

Each stack has a kit that apps copy and own, like the web kit: [kit/expo](kit/expo/) (`src/asaas-mobile/`) and [kit/flutter](kit/flutter/) (`lib/asaas_ui/`). Use its pieces before writing new ones:

- **Look:** light and dark tokens from the web kit, the three Thmanyah cuts, cards, buttons, fields, segmented control, status pills, sheets, toasts, the screen frame and top bar.
- **Icons:** the web kit's 137 icons, ported by [scripts/port-icons.mjs](scripts/port-icons.mjs), and `AnimatedIcon`, which plays a motion that fits the icon (a bell rings, a pin hops) when it appears and, with `idle`, every few seconds.
- **Behaviour:** language and direction, number, money and time formatting, secure storage, and the API client with token refresh.

Each kit is a small project that type-checks and tests the kit and shows every piece in a demo screen. Copy only the kit folder into an app. To change a kit, read [references/maintaining.md](references/maintaining.md).

## Rules For Both Stacks

- **Arabic first, right to left from the first frame.** Lay out with start and end, never left and right. The kit's chevrons are drawn for Arabic (`chevronLeft` means forward) and mirror themselves in English. An Arabic-only app forces RTL in its native settings; a bilingual app follows the saved choice, else the phone's language. Expo restarts the JavaScript to change language; Flutter changes it live.
- **The kit's tokens, never raw colours.** Light is the default; the person's choice of light or dark is saved. Phones get soft opaque cards instead of the web's glass: blurring behind scrolling content costs frames and battery.
- **Three Thmanyah cuts, each with one job.** Sans for the interface and every number, Serif Display for titles, Serif Text for paragraphs. The font files are licensed: keep the official OTF files out of git and out of anything downloadable (each reference says how). Never convert the web kit's `.woff2` files.
- **Numbers read correctly.** Format through the kit: Latin digits with separators inside left-to-right isolates, the real minus sign, the currency word of the current language (`ر.ي` / `YER`), and times in UTC+3 whatever the phone's zone. Number fields accept Arabic-Indic digits and turn them into Latin ones.
- **Words live in a dictionary.** Interface text goes through a typed `t('key')` with Arabic and English side by side; text from the server comes translated through the `X-Lang` header. Buttons use short imperative verbs («حفظ», «تسجيل دفعة»).
- **Every data screen has four states:** loading (skeletons shaped like the content), error (what went wrong and a retry), empty (what is missing and the next step), and the data. A reload keeps the old data on screen.
- **One API client.** Screens never call `fetch` or `http` themselves, never parse raw JSON, and never see snake_case: the feature's API file maps it. The access token lives in memory, the refresh token in the keychain or keystore; the client refreshes once on a 401 and ends the session only when the server refuses the refresh token. Errors show the server's `message`.
- **Forms.** A visible label on every field, the right keyboard and its next/done key, validation before sending, a busy primary button that cannot be pressed twice, the server's error above the button, and the focused field kept above the keyboard. Creating an order or a payment sends an idempotency key so a retry never creates two.
- **Respect motion settings.** Entrances, idle icons and skeleton pulses stop when the phone asks for less motion.
- **Secrets are never in the app.** Everything compiled into a phone app can be read: `EXPO_PUBLIC_` values and `--dart-define` values are public. Keys stay on the server.

## Accessibility

- Every tap target is at least 48 points (the kit's `TAP`); an icon-only button has a spoken label.
- A state is never shown by colour alone: the status pill pairs its colour with an icon and a word.
- Titles are announced as headings, errors are announced when they appear, and decorative icons are hidden from screen readers.
- Layouts survive large text (1.3× and more) and narrow phones (360×640) in both languages without clipping; long content scrolls.
- Safe areas, the home indicator and the keyboard never cover a button or a field.

## Security

Store tokens only in the keychain or keystore, talk to HTTPS only, check every link from the API before opening it (`https`, `mailto`, `tel`), keep WebViews to trusted pages without bridges, request only the permissions a feature uses (with an Arabic reason), and log no personal data. Read [references/security.md](references/security.md) for the full list and for mobile security reviews.

## Testing And Verification

Pick the smallest check that proves the change:

1. The stack's static checks pass (Expo: `npx tsc --noEmit` and `npx expo lint`; Flutter: `flutter analyze` and `dart format --set-exit-if-changed .`).
2. Unit and widget tests for formatters, API mapping, controllers or hooks, and critical screens (`npx jest` / `flutter test`).
3. The screen in Arabic and English (if offered), light and dark, at 360×640 with large text, and with the keyboard open on forms.
4. The main action, a network failure with its retry, and the empty state.
5. Anything native (permissions, notifications, camera, biometrics, deep links, store builds) on an emulator or a phone. The Expo web preview proves layout only.
6. After changing native settings, the permissions, URL schemes and exported components are still the minimum.

## Workflow

1. Settle the behaviour, the screens it touches and their states.
2. Read the existing code; reuse the kit and the project's components before writing new ones.
3. Build from the data outward: the API calls and their types, then the state (hook or controller), then the screen and its route.
4. Add the words in Arabic and English together.
5. Run the checks above, then update the project's README for any new setup, permission or build step.

## Boundaries

- Do not edit generated native folders by hand in Expo projects (`android/`, `ios/`); configure them through `app.json` and config plugins.
- Do not add a state library, UI kit or native module the feature does not need.
- Do not commit signing keys, keystores, store or service-account credentials, or the Thmanyah font files.
- Do not reorganise a working app to match this skill.
- Do not build or submit store releases, change signing, publish over-the-air updates, or touch production systems unless explicitly asked.
