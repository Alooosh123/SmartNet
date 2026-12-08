# Phone App Security

The checks every ASAAS phone app passes, and how to review one. They follow the OWASP Mobile Application Security Verification Standard (MASVS) areas. For a full audit of a project, use the `security-review` skill as well; this list is what is specific to phones.

## Storage (MASVS-STORAGE)

- Tokens, PINs and anything that signs a person in live only in the keychain or keystore: `expo-secure-store` or `flutter_secure_storage`, through the kit's `storage`. The access token stays in memory.
- Never in AsyncStorage, `shared_preferences`, MMKV or SQLite without an encryption key held in the keystore, plain files, the clipboard, or logs.
- Personal data cached for offline use (names, phone numbers, balances) is the minimum the screen needs and is deleted on sign-out.
- Sign-out clears the session (`signOutLocally()` / the Flutter client's sign-out), cached personal data, and any queued writes that belong to the person.

## Network (MASVS-NETWORK)

- HTTPS only. Android: no `usesCleartextTraffic` in release builds. iOS: no App Transport Security exceptions in release builds. A local development API over HTTP is allowed in development builds only.
- One API client sends every request, so headers, timeouts and the refresh rule live in one place.
- Certificate pinning only when the threat model asks for it (payments to a fixed host), with a backup pin and a plan for renewing it; a pin that expires locks every user out.

## Authentication (MASVS-AUTH)

- The server decides what a person may do; the app only hides what they cannot do.
- Refresh tokens rotate (the server answers a new one) and the server can revoke them. A refused refresh token ends the session; a network failure does not.
- Biometrics unlock a secret kept on the phone (`expo-local-authentication` with the secure store's `requireAuthentication`, or `local_auth` with `flutter_secure_storage`); they never replace the server's sign-in.
- Sensitive actions (changing the phone number, a large payment) ask again on the server, with a fresh password or one-time code.

## Code and build (MASVS-CODE, MASVS-RESILIENCE)

- No secrets in the app. `EXPO_PUBLIC_` values, `--dart-define` values, `google-services.json` and everything in the bundle can be read by anyone who has the app. API keys for paid services stay on the server.
- Release builds: not debuggable, no development menu, no verbose logging, Flutter built with `--obfuscate --split-debug-info`.
- Dependencies come through `npx expo install` or `flutter pub add`, from their official registries, and are kept current; remove packages nobody uses.
- Signing keys, keystores and store credentials never enter git.

## Platform (MASVS-PLATFORM)

- Permissions: only those a shipped feature uses, each asked at the moment it is needed with an Arabic reason (`app.json` plugin options or `Info.plist` usage strings; `AndroidManifest.xml` through the config plugin in Expo). Remove permissions a removed feature left behind.
- Deep links and notification payloads are input: validate the route and the ids, then load the record through the API with the person's own permissions. Never act (pay, delete) straight from a link.
- Links from the API open only when they are `https`, `mailto` or `tel` (check before `Linking.openURL` / `launchUrl`).
- WebViews: avoid them for untrusted content. When needed, allow only trusted origins, no file access, and no JavaScript bridge, or validate every message from it.
- Android: no exported activities, services or receivers beyond the launcher and the app's own deep links.
- Screens that show money or identity documents may hide their content in the app switcher (`expo-screen-capture`, or `FLAG_SECURE` on Android) when the product asks for it.

## Privacy (MASVS-PRIVACY)

- Logs and crash reports carry ids, never names, phone numbers, documents or tokens.
- Analytics are off unless the product owner asked for them, and never receive personal data.
- The store's data safety and privacy labels match what the app really sends.

## Reviewing a phone app

1. Read `app.json`/`app.config.*` or `AndroidManifest.xml` and `Info.plist`: permissions, URL schemes, cleartext settings, exported components.
2. Search for secrets and unsafe storage: `grep -rniE "api[_-]?key|secret|password|token" src lib --include=*.ts --include=*.tsx --include=*.dart`, then check each hit; `grep -rnE "AsyncStorage|SharedPreferences|shared_preferences|localStorage" src lib`.
3. Follow sign-in end to end: where each token is stored, what happens on a 401, what sign-out clears.
4. Check every `openURL`/`launchUrl`, WebView and deep-link handler.
5. Check logging (`console.log`, `print`, `debugPrint`) for personal data and that release builds strip it.
6. Report each finding with the file and line, what an attacker could do, and the fix, most severe first.
