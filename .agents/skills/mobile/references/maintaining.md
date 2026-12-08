# Maintaining The Mobile Kits

For whoever changes `kit/expo` or `kit/flutter`. Building an app with a kit needs none of this.

## Where the kits come from

- **Expo** (`kit/expo/src/asaas-mobile/`): generalised in December 2026 from the اطبع لي phone app (its theme, formatting, token refresh, `useApi`, motion, `AnimatedIcon` and components), with the language switch from سراج. Product-specific parts (shops, maps, the studio, the courier) were left out.
- **Flutter** (`kit/flutter/lib/asaas_ui/`): a port of the Expo kit with the same pieces and names (prefixed `Asaas`), checked against the font and theme setup of أجّر لي.
- **Icons**: both are generated from the web kit (`frontend/asaas-ui/template/src/asaas-ui/ui/Icon.tsx`) by `scripts/port-icons.mjs`.

## Keep the two kits and the web kit in step

- Tokens are the web kit's (`styles/tokens.css`) plus the phone-only opaque surfaces (`card`, `cardStrong`). A colour that changes on the web changes in `theme.ts` and `tokens.dart`.
- A new icon or a redrawn one is made on the web kit first, then:

  ```bash
  node mobile/scripts/port-icons.mjs
  ```

  It rewrites `kit/expo/src/asaas-mobile/iconPaths.tsx` and `kit/flutter/lib/asaas_ui/icon_paths.dart`. Never edit those two files by hand. If the new icon should move, add it to the default motion map in both `AnimatedIcon.tsx` and its Flutter twin.
- A component, a formatter or a kit word changes in both kits in the same change, with the same name and behaviour, and in the demo screen of each.
- Formatting follows the web kit's rules (isolates, U+2212, `formatSigned(value, direction)`), except the currency word, which follows the language on phones.

## Bringing an app's change back

Each app owns its copy of the kit. When an app adds something general (a component every app needs, a fix, a better default):

1. Compare the app's kit folder with the kit, ignoring line endings (`diff -r --strip-trailing-cr`). Keep only what is newer and general; product wording and screens stay in the app.
2. Port it by hand into both kits, keeping the conventions: tokens instead of colours, start/end instead of left/right, words through `kitText`, nothing that needs a new native module unless every app needs it.
3. Update the demo screens, the tests, and this file's history.

## Checks before a kit change is done

Expo (needs Node 20 or later):

```bash
cd mobile/kit/expo
npm install
npm run check                                  # tsc --noEmit and jest
npx expo export --platform web --output-dir dist   # then open dist/ with any static server
```

Copy the five official font files into `mobile/kit/expo/assets/fonts/thmanyah/` (ignored by git) before the web export; tests do not need them.

Flutter:

```bash
cd mobile/kit/flutter
flutter pub get
dart format --set-exit-if-changed lib test
flutter analyze
flutter test
```

Then look at the demo in Arabic and English, light and dark, at 375×812: the Expo web export in a browser, and the Flutter demo on an emulator or through a widget test that writes a screenshot. Check the icon gallery after running the port script.

Git history is the backup: there is no need to copy a kit elsewhere before changing it.
