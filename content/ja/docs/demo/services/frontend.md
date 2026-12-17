---
title: フロントエンド
default_lang_commit: 6a0597f164591750c0fb9bbc100f84054a3f1c47
drifted_from_default: true
cSpell:ignore: enduser typeof xhr
---

フロントエンドは、ユーザーに UI を提供するとともに、UI やその他のクライアントが利用する API を提供する役割を担います。
このアプリケーションは [Next.JS](https://nextjs.org/) をベースにしており、React ベースのウェブ UI と API ルートを提供します。

[フロントエンドのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/frontend/)

## サーバー計装 {#server-instrumentation}

Node.js アプリケーションの起動時に Node の required モジュールを使って SDK と自動計装を初期化することが推奨されます。
OpenTelemetry Node.js SDK を初期化する際に、利用する自動計装ライブラリをオプションで指定するか、主要なフレームワークを網羅する `getNodeAutoInstrumentations()` 関数を使用できます。
`utils/telemetry/Instrumentation.js` ファイルには、OTLP エクスポート、リソース属性、サービス名に関する標準の [OpenTelemetry 環境変数](/docs/specs/otel/configuration/sdk-environment-variables/)に基づいて SDK と自動計装を初期化するために必要なすべてのコードが含まれています。

```javascript
const { NodeSDK } = require('@opentelemetry/sdk-node');
const {
  BaggageSpanProcessor,
} = require('@opentelemetry/baggage-span-processor');
// ... other require() calls elided for brevity.

const BAGGAGE_SPAN_ATTRIBUTES = ['session.id', 'enduser.id'];

const sdk = new NodeSDK({
  instrumentations: getNodeAutoInstrumentations(),
  spanProcessors: [
    new BaggageSpanProcessor((key) => BAGGAGE_SPAN_ATTRIBUTES.includes(key)),
    new BatchSpanProcessor({ exporter: new OTLPTraceExporter() }),
  ],
  logRecordProcessors: [
    new BatchLogRecordProcessor({ exporter: new OTLPLogExporter() }),
  ],
  metricReaders: [
    new PeriodicExportingMetricReader({ exporter: new OTLPMetricExporter() }),
  ],
  resourceDetectors: [
    containerDetector,
    envDetector,
    hostDetector,
    osDetector,
    processDetector,
    alibabaCloudEcsDetector,
    awsEksDetector,
    awsEc2Detector,
    gcpDetector,
  ],
});

sdk.start();
```

`BaggageSpanProcessor` は、ブラウザーから送信された `session.id` と `enduser.id` のバゲージエントリをすべてのサーバースパンにコピーします。
これにより、リクエストのサーバースパンは、そのリクエストを開始したブラウザースパンと同じセッションを保持します。

Node の required モジュールは `--require` コマンドライン引数を使って読み込まれます。
これは `package.json` の `scripts.start` セクションで設定し、`npm start` でアプリケーションを起動することで実現できます。

```json
"scripts": {
  "start": "node --require ./Instrumentation.js server.js",
},
```

## トレース {#traces}

### スパンの例外とステータス {#span-exceptions-and-status}

スパンオブジェクトの `recordException` 関数を使用して、処理済みのエラーの完全なスタックトレースを含むスパンイベントを作成できます。
例外を記録する際は、スパンのステータスも適切に設定するようにしてください。
これは `utils/telemetry/InstrumentationMiddleware.ts` ファイルの `NextApiHandler` 関数の catch ブロックで確認できます。

```typescript
span.recordException(error as Exception);
span.setStatus({ code: SpanStatusCode.ERROR });
```

### 新しいスパンの作成 {#create-new-spans}

新しいスパンは `Tracer.startSpan("spanName", options)` を使って作成・開始できます。
スパンの作成方法を指定するために、いくつかのオプションが使用できます。

- `root: true` は新しいトレースを作成し、このスパンをルートとして設定します。
- `links` は参照すべき他のスパン（別のトレース内のものも含む）へのリンクを指定するために使用します。
- `attributes` はスパンに追加されるキー/バリューのペアで、通常はアプリケーションのコンテキストに使用します。

```typescript
span = tracer.startSpan(`${method}`, {
  root: true,
  kind: SpanKind.SERVER,
  links: [{ context: syntheticSpan.spanContext() }],
  attributes: {
    'demo.synthetic_request': true,
    [ATTR_HTTP_RESPONSE_STATUS_CODE]: response.statusCode,
    [ATTR_HTTP_REQUEST_METHOD]: method,
    [ATTR_USER_AGENT_ORIGINAL]: headers['user-agent'] || '',
    [ATTR_URL_PATH]: target,
    [ATTR_URL_FULL]: `${headers.host}${url}`,
    [ATTR_NETWORK_PROTOCOL_VERSION]: httpVersion,
  },
});
```

## ブラウザー計装 {#browser-instrumentation}

フロントエンドが提供するウェブベースの UI も、ウェブブラウザー向けに計装されています。
OpenTelemetry の計装は `pages/_app.tsx` の Next.js App コンポーネントの一部として含まれています。
ここで計装がインポートされ、初期化されます。

```typescript
import FrontendTracer from '../utils/telemetry/FrontendTracer';

if (typeof window !== 'undefined') FrontendTracer();
```

`utils/telemetry/FrontendTracer.ts` ファイルは、`@opentelemetry/browser-sdk` の `startBrowserSdk` を使用して [OpenTelemetry ブラウザー SDK](https://github.com/open-telemetry/opentelemetry-browser) を初期化します。
ブラウザー SDK はトレーサーおよびロガープロバイダー、プロパゲーター、コンテキストマネージャー、OTLP/HTTP バッチプロセッサーを管理するため、これらを手動で組み立てる必要はありません。
計装は `@opentelemetry/browser-instrumentation` パッケージから提供されます。

ブラウザーは以下を出力します。

- fetch、XHR、ドキュメントロードの**スパン**。
- クリック、Web Vitals、エラー、コンソールメッセージ、ナビゲーション、およびタイミング（リソース、ナビゲーション、要素、ロングアニメーションフレーム）などのユーザーアクションの**イベント**（OTLP ログとしてエクスポートされます）。

スパンは `NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` にエクスポートされ、イベントは `NEXT_PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` にエクスポートされます。
どちらも `PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` と `PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` 環境変数から設定され、OpenTelemetry コレクターに転送する frontend-proxy の `/otlp-http` ルートを指します。
両方のエクスポート URL は fetch、XHR、リソースタイミングの計装から無視されるため、SDK は自身のエクスポートをトレースしません。

各スパンおよびログレコードは、以下を追加するプロセッサーによってエンリッチされます。

- ブラウザー SDK セッションマネージャーからの `session.id`。
- 現在のページ URL などのドキュメント属性。
- `EnduserIdProcessor` と `EnduserIdLogRecordProcessor` を通じたデモセッションのユーザー ID である `enduser.id`。

バックエンドサービスに `synthetic_request` 属性フラグを引き継ぐために、`applyCustomAttributesOnSpan` 設定関数が fetch と XHR の計装に設定されており、すべてのブラウザー側のリクエストスパンにこの属性が含まれます。

```typescript
import { ConsoleInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/console';
import { DocumentLoadInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/document-load';
import { FetchInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/fetch';
import { XhrInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/xhr';
// ... other instrumentation imports elided for brevity.
import { startBrowserSdk } from '@opentelemetry/browser-sdk';
import { browserDetector } from '@opentelemetry/browser-sdk/browser-detector';
import {
  createDocumentLogRecordProcessor,
  createDocumentSpanProcessor,
  createLocationDocumentProvider,
} from '@opentelemetry/browser-sdk/document';
import {
  createSessionLogRecordProcessor,
  createSessionSpanProcessor,
} from '@opentelemetry/browser-sdk/session';
import { sessionManager } from './BrowserSession';
import { EnduserIdLogRecordProcessor } from './EnduserIdLogRecordProcessor';
import { EnduserIdProcessor } from './EnduserIdProcessor';

const {
  NEXT_PUBLIC_OTEL_SERVICE_NAME = '',
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT = '',
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT = '',
  IS_SYNTHETIC_REQUEST = '',
} = typeof window !== 'undefined' ? window.ENV : {};

const tracesUrl =
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT ||
  'http://localhost:4318/v1/traces';
const logsUrl =
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT ||
  'http://localhost:4318/v1/logs';
const exportUrls = [tracesUrl, logsUrl];

const batchProcessorConfig = { scheduledDelayMillis: 500 };

const FrontendTracer = async () => {
  await sessionManager.start();

  const documentProvider = createLocationDocumentProvider();

  const sdk = startBrowserSdk({
    serviceName: NEXT_PUBLIC_OTEL_SERVICE_NAME,
    resourceAttributes: browserDetector.detect().attributes,
    traces: {
      processors: [
        createSessionSpanProcessor(sessionManager),
        createDocumentSpanProcessor(documentProvider),
        new EnduserIdProcessor(),
      ],
      exportConfig: { url: tracesUrl },
      batchProcessorConfig,
    },
    logs: {
      processors: [
        createSessionLogRecordProcessor(sessionManager),
        createDocumentLogRecordProcessor(documentProvider),
        new EnduserIdLogRecordProcessor(),
      ],
      exportConfig: { url: logsUrl },
      batchProcessorConfig,
    },
    instrumentations: [
      new ConsoleInstrumentation(),
      new DocumentLoadInstrumentation(),
      // ... other event instrumentations elided for brevity.
      new FetchInstrumentation({
        propagateTraceHeaderCorsUrls: [/.*/],
        ignoreUrls: exportUrls,
        applyCustomAttributesOnSpan(span) {
          span.setAttribute('demo.synthetic_request', IS_SYNTHETIC_REQUEST);
        },
      }),
      new XhrInstrumentation({
        propagateTraceHeaderCorsUrls: [/.*/],
        ignoreUrls: exportUrls,
        applyCustomAttributesOnSpan(span) {
          span.setAttribute('demo.synthetic_request', IS_SYNTHETIC_REQUEST);
        },
      }),
    ],
  });

  if (sdk.invalidConfig) {
    throw new Error(
      'Browser SDK failed to start due to an invalid configuration',
    );
  }
};

export default FrontendTracer;
```

### ブラウザーセッション {#browser-sessions}

`utils/telemetry/BrowserSession.ts` ファイルは、ブラウザー SDK で使用されるセッションマネージャーを作成します。
セッション ID はローカルストレージに保存され、30分間の非アクティブ後、または最大4時間経過後にローテーションされます。

```typescript
import {
  createDefaultSessionIdGenerator,
  createLocalStorageSessionStore,
  createSessionManager,
} from '@opentelemetry/browser-sdk/session';

export const sessionManager = createSessionManager({
  sessionIdGenerator: createDefaultSessionIdGenerator(),
  sessionStore: createLocalStorageSessionStore(),
  maxDuration: 4 * 60 * 60,
  inactivityTimeout: 30 * 60,
});
```

## メトリクス {#metrics}

TBD

## ログ {#logs}

ブラウザー SDK が出力するブラウザーイベントは、イベント名と属性のみを持ち、ボディや重大度テキストは含みません。
ログ UI で読みやすくするために、OpenTelemetry コレクターはログパイプラインで `transform/browser_events` プロセッサーを使用し、イベント名からログボディを設定し、重大度番号から重大度テキストを導出します。

## バゲージ {#baggage}

OpenTelemetry のバゲージは、リクエストがシンセティック（負荷生成ツールからのもの）かどうかを確認するためにフロントエンドで活用されています。
シンセティックリクエストは新しいトレースの作成を強制します。
新しいトレースのルートスパンには、HTTP リクエストの計装スパンと同じ属性の多くが含まれます。

バゲージアイテムが設定されているかどうかを判定するには、`propagation` API を使ってバゲージヘッダーを解析し、`baggage` API を使ってエントリーを取得または設定します。

```typescript
const baggage = propagation.getBaggage(context.active());
if (baggage?.getEntry("synthetic_request")?.value == "true") {...}
```

バゲージは、ブラウザーセッションをバックエンドに伝搬するためにも使用されます。
各 API 呼び出しの前に、`gateways/Api.gateway.ts` はブラウザー SDK セッションマネージャーからの `session.id` エントリとデモセッションのユーザー ID からの `enduser.id` エントリを設定します。
サーバー側では、`BaggageSpanProcessor` が両方のエントリをサーバースパンにコピーします（[サーバー計装](#server-instrumentation)を参照）。

```typescript
const baggage = propagation.getActiveBaggage() || propagation.createBaggage();
const sessionId = sessionManager.getSessionId();
let newBaggage = baggage.setEntry(AttributeNames.ENDUSER_ID, { value: userId });
if (sessionId) {
  newBaggage = newBaggage.setEntry(AttributeNames.SESSION_ID, {
    value: sessionId,
  });
}
const newContext = propagation.setBaggage(context.active(), newBaggage);
```
