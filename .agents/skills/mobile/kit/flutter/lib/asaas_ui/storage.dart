import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Small values kept on the phone, in the keychain (iOS) or the keystore (Android).
///
/// The refresh token lives here, and so do the two settings the first frame needs (language, light or dark).
/// Never put a token, PIN or personal financial data in shared preferences, a file or a log.
///
/// The calls can throw (a keychain that is still locked after a reboot): callers that only remember a
/// setting catch and carry on; the API client treats a failed read as "no saved session".
class AsaasSecureStorage {
  /// Backed by flutter_secure_storage with its default options.
  AsaasSecureStorage([
    FlutterSecureStorage backend = const FlutterSecureStorage(),
  ]) : _backend = backend,
       _memory = null;

  /// Kept in memory only: for tests, previews and widget catalogues.
  AsaasSecureStorage.memory([Map<String, String>? initial])
    : _backend = null,
      _memory = {...?initial};

  final FlutterSecureStorage? _backend;
  final Map<String, String>? _memory;

  Future<String?> get(String key) async {
    final memory = _memory;
    if (memory != null) return memory[key];
    return _backend!.read(key: key);
  }

  Future<void> set(String key, String value) async {
    final memory = _memory;
    if (memory != null) {
      memory[key] = value;
      return;
    }
    await _backend!.write(key: key, value: value);
  }

  Future<void> remove(String key) async {
    final memory = _memory;
    if (memory != null) {
      memory.remove(key);
      return;
    }
    await _backend!.delete(key: key);
  }
}
