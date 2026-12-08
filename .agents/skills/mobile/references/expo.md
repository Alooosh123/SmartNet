# Expo (React Native) Apps

How ASAAS builds phone apps with Expo, React Native and TypeScript. The rules in `SKILL.md` apply; this file is the how.

## Expo changes fast: check the docs for your version

Expo ships breaking changes with each SDK. Before using an Expo, EAS or React Native API, read the `expo` major version in `package.json` and check the matching docs (`https://docs.expo.dev/versions/v<major>.0.0/`), or start from `https://docs.expo.dev/llms.txt`. The kit is checked against SDK 58 (React Native 0.88, React 19.3).

## Commands

```bash
npx create-expo-app@latest <name>   # new app (then delete the template's example screens)
npx expo install <package>          # always, instead of npm install: picks the version that fits the SDK
npx expo start                      # dev server; press a / i for an emulator, w for the web preview
npx tsc --noEmit                    # types
npx expo lint                       # lint
npx jest                            # tests (jest-expo)
npx expo-doctor                     # dependency and config problems
npx expo install --fix              # realign package versions after an SDK upgrade
```

## Start a new app

1. `npx create-expo-app@latest <name>` and remove the example screens and components. Routes live in `src/app/`: if the template put `app/` at the root, move it there.
2. Install what the kit uses:
   `npx expo install expo-router expo-font expo-localization expo-secure-store expo-splash-screen expo-status-bar react-native-svg react-native-safe-area-context react-native-screens`
3. Copy `mobile/kit/expo/src/asaas-mobile/` from the skills repo to `src/asaas-mobile/`. Set `"paths": { "@/*": ["./src/*"] }` in `tsconfig.json`, with `"strict": true`.
4. Fonts: put the five official files named in `src/asaas-mobile/fonts.ts` into `assets/fonts/thmanyah/`, exactly as they come from https://font.thmanyah.com/. Add `assets/fonts/thmanyah/*.otf` to `.gitignore`. Create `.easignore` as a copy of `.gitignore` without that line (EAS reads `.easignore` instead of `.gitignore`, so builds still pack the fonts). Keep a short `assets/fonts/thmanyah/README.md` saying where the files come from, so a fresh checkout knows what to copy.
5. `app.json` plugins:

   ```json
   "plugins": [
     "expo-router",
     "expo-secure-store",
     "expo-font",
     ["expo-localization", { "supportsRTL": true, "forcesRTL": true, "supportedLocales": ["ar"] }]
   ]
   ```

   A bilingual app drops `forcesRTL` and lists `["ar", "en"]`.
6. Root layout: start from `mobile/kit/expo/src/app/_layout.tsx`. At the top of the module, before anything is drawn, it calls `setupLanguage({ languages: ['ar'] })` (or `['ar', 'en']`), `configureApi({ baseUrl, onSignedOut })` and `matchLayoutDirection()`; it waits for the fonts behind the splash screen and wraps the app in `SafeAreaProvider`, `ThemeProvider` and `ToastProvider`.
7. `src/lib/config.ts` is the only file that reads `process.env`: `EXPO_PUBLIC_API_BASE` from `.env` (development) and `.env.production` (store builds). Everything `EXPO_PUBLIC_` is built into the app and readable by anyone.

## Folders

```text
src/
|-- app/                 Routes only (Expo Router): each file is a screen, `_layout.tsx` files are navigators.
|-- asaas-mobile/        The kit (copied; the app owns it).
|-- features/<feature>/  One business capability:
|   |-- api.ts               Calls, server types (snake_case) and their mapping to the app's types (camelCase).
|   |-- use<Feature>.ts      State for the screens: wraps `useApi` and the actions.
|   |-- components/          Pieces only this feature uses (create when a screen grows past one file).
|   `-- rules.ts             Business rules as plain functions, when there are any (totals, eligibility).
`-- lib/                 config.ts, words.ts (the app's dictionary), small shared helpers.
```

Route files stay thin: read params, call the feature's hook, render kit pieces and feature components. A feature never imports another feature's internals; what two features share moves to `lib/`. Add `domain/`, `data/` and `presentation/` folders only when a feature carries real business rules (a till, an accounting flow); keep the same direction then: screens use rules, rules know nothing about React or HTTP.

## Building screens with the kit

```tsx
import { useLocalSearchParams } from 'expo-router';
import { Button, EmptyState, ErrorState, ListSkeleton, Screen, StatusPill, TopBar, formatMoney, useApi } from '@/asaas-mobile';
import { t } from '@/lib/words';

export default function Invoices() {
  const { data, error, loading, reload } = useApi<Invoice[]>('/invoices');
  return (
    <Screen footer={<Button label={t('newInvoice')} icon="plus" onPress={…} />}>
      <TopBar title={t('invoices')} />
      {loading && !data ? <ListSkeleton /> : null}
      {error && !data ? <ErrorState error={error} onRetry={reload} /> : null}
      {data && !data.length ? <EmptyState icon="receipt" title={t('noInvoices')} body={t('noInvoicesBody')} /> : null}
      {data?.map((invoice) => …)}
    </Screen>
  );
}
```

- `Screen` is a scrolling page with safe areas, a pinned `footer` that rides above the keyboard, and sections that rise into place. For long or endless lists use a `FlatList` (with the kit's pieces in its rows and `ListHeaderComponent`) instead of mapping inside `Screen`.
- Text goes through `Txt`, `Title`, `Paragraph` and `Muted` only. Custom fonts ignore `fontWeight` on Android, so the weight picks the font file.
- Words: `src/lib/words.ts` exports `const t = defineWords({ ar: {...}, en: {...} })` (`en: null` for an Arabic-only app). A missing English key fails the type check.
- Icons: `<Icon name="wallet" color={t.text} />` inside controls; `<AnimatedIcon name="bell" idle delay={…} every={…} />` or `IconTile` where something should feel alive (settings rows, quick actions, empty states). Give neighbours rising delays and different periods.
- Toasts for results (`useToast()('تم الحفظ')`), `Sheet` for a short task over the page, `FormError` for a failed form.

## Language and direction

- React Native fixes the layout direction when the app starts. An Arabic-only app gets RTL from `forcesRTL` in `app.json` and never changes it.
- A bilingual app reads the language once (saved choice, else the phone's language, else Arabic). `setLanguage(next)` saves it, sets `I18nManager.forceRTL` and restarts the JavaScript with `reloadAppAsync`; `matchLayoutDirection()` at start-up fixes a mismatch once and never loops.
- Lay out with `marginStart`/`marginEnd`, `paddingStart`/`paddingEnd`, `start`/`end` and `borderTopStartRadius`; React Native mirrors them. `flexDirection: 'row'` already starts at the right in Arabic.
- Directional icons mirror through the kit (`chevronLeft`/`chevronRight` only). Do not flip other icons.

## Sign-in and data

- Sign-in calls the backend, then `saveSession(access_token, refresh_token)`. On a cold start call `refreshSession()` before the first protected request; if it returns false, show sign-in.
- The backend contract: `POST /auth/refresh` with `{"refresh_token": "…"}` answers `{"access_token": "…", "refresh_token": "…" or null}`, and a refused token answers 400, 401 or 403 (only those end the session). Errors are `{"message": "…"}` (the `backend` skill's handlers).
- Creating an order, a payment or anything that costs money sends an `Idempotency-Key` header with a fresh `Crypto.randomUUID()` (`expo-crypto`) per attempt, so a double tap or a retry never creates two.
- Uploads go through `api.form(path, formData)`.
- Offline: show the last data you have with an offline notice rather than an empty screen; queue writes only when the product asks for it.
- Shared server state across many screens (caching, optimistic updates) may justify `@tanstack/react-query`; small app-wide state (the signed-in person) is a React context. Do not add Redux or Zustand without a real need.

## Keyboard, safe areas and gestures

- Android draws apps edge to edge, so `KeyboardAvoidingView` does nothing there. The kit's `Screen` pads by the keyboard's height and scrolls the focused `Field` above it; use `Screen` and `Field` rather than rebuilding that.
- `Sheet` handles its own keyboard and home-indicator padding.
- Tab bars: Expo Router `Tabs` in `src/app/(tabs)/_layout.tsx`, using the kit's icons and colours; pass `tabs` to `Screen` inside a tab so it does not add the home-indicator padding twice.

## Testing

- `jest-expo` with `@testing-library/react-native`. In v14 `render`, `fireEvent` and `rerender` return promises: `await` them.
- Mock the native modules the kit touches: see `mobile/kit/expo/tests/mocks.ts` (an in-memory keychain, a phone language, `expo-router`, safe areas).
- Map the font files to a stub in `jest.config.js` (`'assets/fonts/thmanyah/.+\\.otf$'`), because a clean checkout has no font files.
- Give tests a 30 s timeout: a cold run transforms React Native's modules the first time a test touches them.
- Test the API client with a fake `fetch`, the formatters directly, and screens by role and label (`getByRole('button', { name: 'حفظ' })`).

## Web preview

`npx expo start --web` (or `npx expo export --platform web`) is a fast way to check layout, both languages and both themes in a browser at 375×812. It proves nothing about native modules, and it is for development only: never publish it, because it would host the font files.

## Builds and releases

- Configure native behaviour in `app.json` and config plugins. With Continuous Native Generation, `android/` and `ios/` are generated: never edit them by hand.
- Expo Go only has its bundled native modules. After adding a library with native code, use a development build (`npx expo run:android`, or `eas build --profile development`).
- `eas.json` profiles: `development` (dev client, internal APK), `preview` (internal APK for testers), `production` (store build, `autoIncrement`). Let EAS hold the version (`"appVersionSource": "remote"`).
- `eas update` ships JavaScript-only fixes to installed apps. Native changes (a new module, a permission, the app icon) need a new build. Never publish an update or a store build unless asked.
- Signing keys stay with EAS or in a password manager, never in git (`*.jks`, `*.p8`, `*.p12`, `*.keystore` in `.gitignore`).

## Pitfalls seen in the team's apps

- `I18nManager.forceRTL` does nothing until the JavaScript restarts.
- A text measured before its colour changed can stay clipped on Android after a theme switch; the kit keys text by the scheme.
- JavaScript dates format in the phone's own zone, so a phone set to another country shows other times; the kit formats times itself in UTC+3.
- `BlurView` on every list row drops frames; the kit uses opaque cards.
- Some phones type Arabic-Indic digits; the kit's `Field` turns them into Latin ones on number keyboards, and `latinDigits` does the same for other inputs before parsing.
- `Appearance.setColorScheme` keeps the keyboard and system dialogs in the app's theme; the kit calls it when the theme changes.
