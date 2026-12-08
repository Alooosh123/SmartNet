import 'dart:async';
import 'dart:convert';

import 'package:asaas_mobile_kit/asaas_ui/asaas_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

const base = 'https://api.example.test';

http.Response json(Object? body, int status) => http.Response(
  jsonEncode(body),
  status,
  headers: {'content-type': 'application/json; charset=utf-8'},
);

Matcher apiError(int status, [String? message]) {
  var matcher = isA<AsaasApiException>().having(
    (e) => e.status,
    'status',
    status,
  );
  if (message != null) {
    matcher = matcher.having((e) => e.message, 'message', message);
  }
  return throwsA(matcher);
}

/// A backend whose access tokens expire: only `Bearer <valid>` passes, and /auth/refresh answers [refresh].
class FakeBackend {
  FakeBackend({required this.valid, required this.refresh});

  String valid;
  final Future<http.Response> Function(Map<String, dynamic> body) refresh;
  int refreshCalls = 0;
  final List<String> calls = [];

  late final MockClient client = MockClient((request) async {
    if (request.url.path == '/auth/refresh') {
      refreshCalls++;
      // Slow enough for concurrent requests to pile up behind it.
      await Future<void>.delayed(const Duration(milliseconds: 20));
      return refresh(jsonDecode(request.body) as Map<String, dynamic>);
    }
    calls.add('${request.url.path} ${request.headers['authorization']}');
    if (request.headers['authorization'] == 'Bearer $valid') {
      return json({'path': request.url.path}, 200);
    }
    return json({'message': 'انتهت الجلسة'}, 401);
  });
}

void main() {
  test('sends the bearer token, X-Lang and a JSON body', () async {
    late http.Request seen;
    final storage = AsaasSecureStorage.memory();
    final api = AsaasApi(
      baseUrl: '$base/',
      storage: storage,
      lang: () => AsaasLang.en,
      client: MockClient((request) async {
        seen = request;
        return json({'ok': true}, 201);
      }),
    );
    await api.saveSession(accessToken: 'A1', refreshToken: 'R1');
    final data = await api.post<Map<String, dynamic>>('/payments', {
      'amount': 1250,
    });

    expect(data, {'ok': true});
    expect(seen.url.toString(), '$base/payments');
    expect(seen.method, 'POST');
    expect(seen.headers['Authorization'], 'Bearer A1');
    expect(seen.headers['X-Lang'], 'en');
    expect(seen.headers['Content-Type'], startsWith('application/json'));
    expect(jsonDecode(seen.body), {'amount': 1250});
    expect(await storage.get('asaas.refresh'), 'R1');
    expect(api.hasSession, isTrue);
  });

  test('signed out: no Authorization header, Arabic by default, query parameters kept', () async {
    late http.Request seen;
    final api = AsaasApi(
      baseUrl: base,
      storage: AsaasSecureStorage.memory(),
      client: MockClient((request) async {
        seen = request;
        return json([1, 2], 200);
      }),
    );
    final data = await api.get<List<dynamic>>(
      '/items?page=2',
      query: {'q': 'شاي'},
    );
    expect(data, [1, 2]);
    expect(seen.headers.containsKey('Authorization'), isFalse);
    expect(seen.headers['X-Lang'], 'ar');
    expect(seen.headers.containsKey('Content-Type'), isFalse);
    expect(seen.url.queryParameters, {'page': '2', 'q': 'شاي'});
  });

  test('204 gives null', () async {
    final api = AsaasApi(
      baseUrl: base,
      storage: AsaasSecureStorage.memory(),
      client: MockClient((_) async => http.Response('', 204)),
    );
    expect(await api.delete<Object?>('/payments/1'), isNull);
  });

  test(
    'a 401 refreshes once for all concurrent requests, then each retries once',
    () async {
      final storage = AsaasSecureStorage.memory({'asaas.refresh': 'R1'});
      late final FakeBackend backend;
      backend = FakeBackend(
        valid: 'A2',
        refresh: (body) async {
          expect(body, {'refresh_token': 'R1'});
          return json({'access_token': 'A2', 'refresh_token': 'R2'}, 200);
        },
      );
      var signedOut = 0;
      final api = AsaasApi(
        baseUrl: base,
        storage: storage,
        client: backend.client,
        onSignedOut: () => signedOut++,
      );
      await api.saveSession(accessToken: 'A1');

      final results = await Future.wait([
        api.get<Map<String, dynamic>>('/a'),
        api.get<Map<String, dynamic>>('/b'),
        api.get<Map<String, dynamic>>('/c'),
      ]);

      expect(results.map((r) => r['path']), ['/a', '/b', '/c']);
      expect(backend.refreshCalls, 1);
      for (final path in ['/a', '/b', '/c']) {
        expect(backend.calls.where((c) => c.startsWith('$path ')), [
          '$path Bearer A1',
          '$path Bearer A2',
        ]);
      }
      expect(await storage.get('asaas.refresh'), 'R2');
      expect(signedOut, 0);
    },
  );

  test(
    'a settled refresh is not reused: the next 401 starts a fresh attempt',
    () async {
      final storage = AsaasSecureStorage.memory({'asaas.refresh': 'R1'});
      var issued = 1;
      late final FakeBackend backend;
      backend = FakeBackend(
        valid: 'A2',
        refresh: (body) async {
          issued++;
          backend.valid = 'A$issued';
          return json({'access_token': 'A$issued', 'refresh_token': null}, 200);
        },
      );
      final api = AsaasApi(
        baseUrl: base,
        storage: storage,
        client: backend.client,
      );
      await api.saveSession(accessToken: 'A1');

      await api.get<Object?>('/a');
      expect(backend.refreshCalls, 1);
      // The server expires A2 as well: the next 401 must refresh again.
      backend.valid = 'expired';
      issued = 2;
      final again = await api.get<Map<String, dynamic>>('/b');
      expect(again['path'], '/b');
      expect(backend.refreshCalls, 2);
      // `refresh_token: null` keeps the stored one.
      expect(await storage.get('asaas.refresh'), 'R1');
    },
  );

  test(
    'a refused refresh clears the session and calls onSignedOut once',
    () async {
      final storage = AsaasSecureStorage.memory({'asaas.refresh': 'R1'});
      final backend = FakeBackend(
        valid: 'never',
        refresh: (_) async => json({'message': 'refresh token revoked'}, 401),
      );
      var signedOut = 0;
      final api = AsaasApi(
        baseUrl: base,
        storage: storage,
        client: backend.client,
        onSignedOut: () => signedOut++,
      );
      await api.saveSession(accessToken: 'A1');

      final a = api.get<Object?>('/a');
      final b = api.get<Object?>('/b');
      await expectLater(a, apiError(401, 'انتهت الجلسة'));
      await expectLater(b, apiError(401));

      expect(backend.refreshCalls, 1);
      expect(signedOut, 1);
      expect(api.hasSession, isFalse);
      expect(await storage.get('asaas.refresh'), isNull);
    },
  );

  test('a refresh lost to the network keeps the session (no sign-out on a weak signal)', () async {
    final storage = AsaasSecureStorage.memory({'asaas.refresh': 'R1'});
    final backend = FakeBackend(
      valid: 'never',
      refresh: (_) async => throw http.ClientException('no route'),
    );
    var signedOut = 0;
    final api = AsaasApi(
      baseUrl: base,
      storage: storage,
      client: backend.client,
      onSignedOut: () => signedOut++,
    );
    await api.saveSession(accessToken: 'A1');

    await expectLater(api.get<Object?>('/a'), apiError(401));
    expect(signedOut, 0);
    expect(await storage.get('asaas.refresh'), 'R1');
  });

  test('/auth/ calls never trigger a refresh', () async {
    final backend = FakeBackend(
      valid: 'never',
      refresh: (_) async => json({'access_token': 'x'}, 200),
    );
    final api = AsaasApi(
      baseUrl: base,
      storage: AsaasSecureStorage.memory(),
      client: backend.client,
    );
    await expectLater(
      api.post<Object?>('/auth/login', {'phone': '1'}),
      apiError(401, 'انتهت الجلسة'),
    );
    expect(backend.refreshCalls, 0);
  });

  group('errors', () {
    test("the server's message is surfaced", () async {
      final api = AsaasApi(
        baseUrl: base,
        storage: AsaasSecureStorage.memory(),
        client: MockClient((_) async => json({'message': 'المبلغ مطلوب'}, 422)),
      );
      await expectLater(
        api.post<Object?>('/payments', {}),
        apiError(422, 'المبلغ مطلوب'),
      );
    });

    test('no message: the kit wording, in the current language', () async {
      var lang = AsaasLang.ar;
      final api = AsaasApi(
        baseUrl: base,
        storage: AsaasSecureStorage.memory(),
        lang: () => lang,
        client: MockClient(
          (_) async => http.Response('<html>Bad gateway</html>', 502),
        ),
      );
      await expectLater(
        api.get<Object?>('/x'),
        apiError(502, 'حدث خطأ غير متوقع'),
      );
      lang = AsaasLang.en;
      await expectLater(
        api.get<Object?>('/x'),
        apiError(502, 'Something went wrong'),
      );
    });

    test('network failure → status 0 with the offline wording', () async {
      final api = AsaasApi(
        baseUrl: base,
        storage: AsaasSecureStorage.memory(),
        client: MockClient(
          (_) async => throw http.ClientException('Connection refused'),
        ),
      );
      await expectLater(
        api.get<Object?>('/x'),
        apiError(0, kitTextIn(AsaasLang.ar, AsaasKitText.offline)),
      );
    });

    test('timeout → status 0 with the offline wording', () async {
      final api = AsaasApi(
        baseUrl: base,
        storage: AsaasSecureStorage.memory(),
        lang: () => AsaasLang.en,
        timeout: const Duration(milliseconds: 50),
        client: MockClient((_) => Completer<http.Response>().future),
      );
      final error = await api
          .get<Object?>('/slow')
          .then<Object?>((_) => null, onError: (Object e) => e);
      expect(error, isA<AsaasApiException>());
      error as AsaasApiException;
      expect(error.status, 0);
      expect(error.isOffline, isTrue);
      expect(error.message, kitTextIn(AsaasLang.en, AsaasKitText.offline));
    });

    test('the default timeout is 15 seconds', () {
      expect(
        AsaasApi(baseUrl: base, storage: AsaasSecureStorage.memory()).timeout,
        const Duration(seconds: 15),
      );
    });
  });
}
