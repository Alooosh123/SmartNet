import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'language.dart';
import 'storage.dart';

/// A failed call. [message] is the server's `message` when it sent one, otherwise the kit's wording;
/// [status] is the HTTP status, or 0 when the server could not be reached (no network, timeout).
class AsaasApiException implements Exception {
  const AsaasApiException(this.message, this.status);

  final String message;
  final int status;

  /// The phone could not reach the server.
  bool get isOffline => status == 0;

  @override
  String toString() => message;
}

enum _Refresh { refreshed, rejected, failed }

/// The app's one client for its backend.
///
/// - The access token stays in memory; the refresh token in secure storage ([refreshKey]).
/// - Every request sends `Authorization: Bearer …` when signed in, `X-Lang: ar|en`, and a JSON body with a
///   JSON content type; it gives up after [timeout].
/// - On a 401 it refreshes once through `POST /auth/refresh` (concurrent requests share that one refresh)
///   and retries the request once. When the server refuses the refresh token the session is cleared and
///   [onSignedOut] runs. A refresh that fails because the network dropped keeps the session, so a
///   weak signal never signs anyone out.
/// - 204 gives `null`; anything else that is not OK throws [AsaasApiException].
class AsaasApi {
  AsaasApi({
    required String baseUrl,
    http.Client? client,
    AsaasSecureStorage? storage,
    AsaasLang Function()? lang,
    this.onSignedOut,
    this.timeout = const Duration(seconds: 15),
    this.refreshPath = '/auth/refresh',
    this.refreshKey = 'asaas.refresh',
  }) : _baseUrl = _trimSlash(baseUrl),
       _client = client ?? http.Client(),
       _storage = storage ?? AsaasSecureStorage(),
       _lang = lang ?? _arabic;

  static AsaasLang _arabic() => AsaasLang.ar;
  static String _trimSlash(String url) =>
      url.endsWith('/') ? url.substring(0, url.length - 1) : url;

  String _baseUrl;
  final http.Client _client;
  final AsaasSecureStorage _storage;
  final AsaasLang Function() _lang;

  /// Runs once when the session is over (the server refused the refresh token): go to sign-in.
  void Function()? onSignedOut;
  final Duration timeout;
  final String refreshPath;
  final String refreshKey;

  String? _accessToken;
  Future<_Refresh>? _refreshing;

  String get baseUrl => _baseUrl;
  set baseUrl(String value) => _baseUrl = _trimSlash(value);

  /// True when an access token is in memory. An app that wakes up has none yet and refreshes on the first 401.
  bool get hasSession => _accessToken != null;

  /// The headers every request carries, for the rare call that cannot go through [request] (file uploads).
  Map<String, String> get headers => {
    'Accept': 'application/json',
    'X-Lang': _lang().name,
    if (_accessToken != null) 'Authorization': 'Bearer $_accessToken',
  };

  /// Keeps a new session: the access token in memory and, when given, the refresh token in secure storage.
  Future<void> saveSession({
    required String accessToken,
    String? refreshToken,
  }) async {
    _accessToken = accessToken;
    if (refreshToken != null) await _storage.set(refreshKey, refreshToken);
  }

  /// Signs out on this phone: forgets both tokens. Does not call [onSignedOut].
  Future<void> clearSession() async {
    _accessToken = null;
    try {
      await _storage.remove(refreshKey);
    } catch (_) {
      // A locked keychain: the token is refused by the server anyway once it is revoked there.
    }
  }

  /// The saved refresh token, or null (none, or the keychain could not be read).
  Future<String?> storedRefreshToken() async {
    try {
      return await _storage.get(refreshKey);
    } catch (_) {
      return null;
    }
  }

  /// Swaps the stored refresh token for a new pair. Concurrent callers share one attempt.
  Future<bool> refreshSession() async => await _refresh() == _Refresh.refreshed;

  /// Shared only while it runs: once it settles it is forgotten, so the next 401 starts a fresh attempt.
  Future<_Refresh> _refresh() =>
      _refreshing ??= _doRefresh().whenComplete(() => _refreshing = null);

  Future<_Refresh> _doRefresh() async {
    final token = await storedRefreshToken();
    if (token == null) {
      await _endSession();
      return _Refresh.rejected;
    }
    final http.Response response;
    try {
      response = await _send(
        'POST',
        _url(refreshPath),
        {'refresh_token': token},
        null,
        null,
      );
    } on Exception {
      return _Refresh.failed;
    }
    final status = response.statusCode;
    if (status == 400 || status == 401 || status == 403) {
      await _endSession();
      return _Refresh.rejected;
    }
    if (status < 200 || status >= 300) return _Refresh.failed;
    final body = _read(response);
    if (body is! Map<String, dynamic>) return _Refresh.failed;
    final access = body['access_token'];
    if (access is! String || access.isEmpty) return _Refresh.failed;
    _accessToken = access;
    final next = body['refresh_token'];
    if (next is String && next.isNotEmpty) {
      try {
        await _storage.set(refreshKey, next);
      } catch (_) {
        // Keep going with the access token; the old refresh token stays until the next sign-in.
      }
    }
    return _Refresh.refreshed;
  }

  /// The server refused the session: forget it and tell the app, once.
  Future<void> _endSession() async {
    final hadSession =
        _accessToken != null || await storedRefreshToken() != null;
    await clearSession();
    if (hadSession) onSignedOut?.call();
  }

  Uri _url(String path, [Map<String, String>? query]) {
    final url = Uri.parse('$_baseUrl$path');
    if (query == null || query.isEmpty) return url;
    return url.replace(queryParameters: {...url.queryParameters, ...query});
  }

  Future<http.Response> _send(
    String method,
    Uri url,
    Object? body,
    Map<String, String>? extra,
    String? token,
  ) {
    Future<http.Response> go() async {
      final request = http.Request(method, url);
      request.headers['Accept'] = 'application/json';
      request.headers['X-Lang'] = _lang().name;
      if (token != null) request.headers['Authorization'] = 'Bearer $token';
      if (extra != null) request.headers.addAll(extra);
      if (body != null) {
        request.headers['Content-Type'] = 'application/json; charset=utf-8';
        request.body = jsonEncode(body);
      }
      return http.Response.fromStream(await _client.send(request));
    }

    return go().timeout(timeout);
  }

  static Object? _read(http.Response response) {
    if (response.statusCode == 204 || response.bodyBytes.isEmpty) return null;
    final type = response.headers['content-type'] ?? '';
    if (!type.contains('json')) return null;
    try {
      return jsonDecode(utf8.decode(response.bodyBytes));
    } on FormatException {
      return null;
    }
  }

  /// Sends one request and returns the decoded JSON (`null` for 204 or a body that is not JSON).
  /// [body] is encoded as JSON.
  Future<Object?> request(
    String method,
    String path, {
    Object? body,
    Map<String, String>? headers,
    Map<String, String>? query,
  }) async {
    final url = _url(path, query);
    final guarded = !path.startsWith('/auth/');
    http.Response response;
    var used = _accessToken;
    try {
      response = await _send(method, url, body, headers, used);
      if (response.statusCode == 401 && guarded) {
        // Another request may have refreshed while this one was on its way: then just retry.
        final current = _accessToken;
        final fresh = current != null && current != used;
        if (fresh || await _refresh() == _Refresh.refreshed) {
          used = _accessToken;
          response = await _send(method, url, body, headers, used);
        }
      }
    } on Exception {
      throw AsaasApiException(kitTextIn(_lang(), AsaasKitText.offline), 0);
    }

    final data = _read(response);
    final status = response.statusCode;
    // The token this request carried is refused: forget it (unless a newer one arrived meanwhile).
    if (status == 401 && guarded && _accessToken == used) _accessToken = null;
    if (status >= 200 && status < 300) return data;
    final message = data is Map<String, dynamic> ? data['message'] : null;
    throw AsaasApiException(
      message is String && message.trim().isNotEmpty
          ? message
          : kitTextIn(_lang(), AsaasKitText.unexpectedError),
      status,
    );
  }

  /// `final me = await api.get<Map<String, dynamic>>('/me');`
  Future<T> get<T>(String path, {Map<String, String>? query}) async =>
      await request('GET', path, query: query) as T;

  Future<T> post<T>(String path, [Object? body]) async =>
      await request('POST', path, body: body) as T;

  Future<T> put<T>(String path, [Object? body]) async =>
      await request('PUT', path, body: body) as T;

  Future<T> patch<T>(String path, [Object? body]) async =>
      await request('PATCH', path, body: body) as T;

  Future<T> delete<T>(String path) async => await request('DELETE', path) as T;

  /// Closes the underlying HTTP client.
  void close() => _client.close();
}
