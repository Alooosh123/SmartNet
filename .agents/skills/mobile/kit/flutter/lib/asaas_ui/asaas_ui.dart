// The ASAAS mobile UI kit for Flutter: the same pieces, names, tokens and behaviour as the Expo kit,
// Arabic right to left by default, English left to right optional.
//
// Copy the whole `lib/asaas_ui/` folder into the app and import this file:
//   import 'asaas_ui/asaas_ui.dart';
//
// Dependencies (pubspec.yaml): flutter_localizations (sdk), flutter_svg, flutter_secure_storage, http.
//
// Fonts: the Thmanyah files are licensed and never committed. Copy them into assets/fonts/thmanyah/
// under their official file names (the licence forbids renaming them) and declare these families in the
// app's pubspec.yaml (without them Flutter uses the phone's own font):
//
// flutter:
//   fonts:
//     - family: ThmanyahSans
//       fonts:
//         - asset: assets/fonts/thmanyah/thmanyahsans-Regular.otf
//           weight: 400
//         - asset: assets/fonts/thmanyah/thmanyahsans-Medium.otf
//           weight: 500
//         - asset: assets/fonts/thmanyah/thmanyahsans-Bold.otf
//           weight: 700
//     - family: ThmanyahSerifDisplay
//       fonts:
//         - asset: assets/fonts/thmanyah/thmanyahserifdisplay-Bold.otf
//           weight: 700
//     - family: ThmanyahSerifText
//       fonts:
//         - asset: assets/fonts/thmanyah/thmanyahseriftext-Regular.otf
//           weight: 400

export 'api.dart';
export 'feedback.dart';
export 'format.dart';
export 'icon_paths.dart';
export 'icons.dart';
export 'language.dart';
export 'layout.dart';
export 'motion.dart';
export 'storage.dart';
export 'theme.dart';
export 'tokens.dart';
export 'widgets.dart';
