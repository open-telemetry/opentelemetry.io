---
title: フロントエンド
default_lang_commit: 045523136fd9fd60ce912cd917f6e3cdc1576f3f
cSpell:ignore: enduser pino typeof xhr
---

フロントエンドは、ユーザーに UI を提供するとともに、UI やその他のクライアントが利用する API を提供する役割を担います。
このアプリケーションは [Next.JS](https://nextjs.org/) をベースにしており、React ベースのウェブ UI と API ルートを提供します。

[フロントエンドのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/frontend/)

## サーバー計装 {#server-instrumentation}

Node.js アプリケーションの起動時に Node の required モジュールを使って SDK と自動計装を初期化することが推奨されます。
OpenTelemetry Node.js SDK を初期化する際に、利用する自動計装ライブラリをオプションで指定するか、主要なフレームワークを網羅する `getNodeAutoInstrumentations()` 関数を使用できます。
`utils/telemetry/Instrumentation.js` ファイルには、OTLP エクスポート、リソース属性、サービス名に関する標準の [OpenTelemetry 環境変数](/docs/specs/otel/configuration/sdk-environment-variables/)に基づいて SDK と自動計装を初期化するために必要なすべてのコードが含まれています。
トレース、メトリクス、ログは OTLP/HTTP と protobuf エンコーディングを使用して `OTEL_EXPORTER_OTLP_ENDPOINT` にエクスポートされ、デフォルトでは OpenTelemetry コレクターの OTLP/HTTP ポート（`4318`）を指します。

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
このブロックは HTTP 自動計装によって作成されたアクティブスパンを取得します。

```typescript
const span = trace.getSpan(context.active()) as Span;
// ...
span.recordException(error as Exception);
span.setStatus({ code: SpanStatusCode.ERROR });
```

## ブラウザー計装 {#browser-instrumentation}

フロントエンドが提供するウェブベースの UI も、ウェブブラウザー向けに計装されています。
OpenTelemetry の計装は `pages/_app.tsx` の Next.js App コンポーネントの一部として含まれています。
ここで計装がインポートされ、初期化されます。

```typescript
import FrontendTracer from '../utils/telemetry/FrontendTracer';

if (typeof window !== 'undefined') {
  FrontendTracer();
  // ... OpenFeature のセットアップは簡潔さのために省略。
}
```

`utils/telemetry/FrontendTracer.ts` ファイルは、`@opentelemetry/browser-sdk` の `startBrowserSdk` を使用して [OpenTelemetry ブラウザー SDK](https://github.com/open-telemetry/opentelemetry-browser) を初期化します。
ブラウザー SDK はトレーサーおよびロガープロバイダー、プロパゲーター、コンテキストマネージャー、OTLP/HTTP バッチプロセッサーを管理するため、これらを手動で組み立てる必要はありません。
計装は `@opentelemetry/browser-instrumentation` パッケージから提供されます。

ブラウザーは以下を出力します。

- fetch、XHR、ドキュメントロードの**スパン**。
- クリック、Web Vitals、エラー、コンソールメッセージ、ナビゲーション、およびタイミング（リソース、ナビゲーション、要素、ロングアニメーションフレーム）などのユーザーアクションの**イベント**（OTLP ログとしてエクスポートされます）。

スパンは `NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` にエクスポートされ、イベントは `NEXT_PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` にエクスポートされます。
どちらも `PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` と `PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` 環境変数から設定され、OpenTelemetry コレクターに転送する frontend-proxy の `/otlp-http` ルートを指します。
シンセティックリクエストの場合は、[バゲージ](#baggage)で説明されているように、両方ともかわりにコレクターを直接指します。
両方のエクスポート URL は fetch、XHR、リソースタイミングの計装から無視されるため、SDK は自身のエクスポートをトレースしません。

各スパンおよびログレコードは、以下を追加するプロセッサーによってエンリッチされます。

- ブラウザー SDK セッションマネージャーからの `session.id`。
- 現在のページ URL などのドキュメント属性。
- `EnduserIdProcessor` と `EnduserIdLogRecordProcessor` を通じたデモセッションのユーザー ID である `enduser.id`。

負荷生成ツールによるブラウザーリクエストをマークするために、`applyCustomAttributesOnSpan` 設定関数が fetch と XHR の計装に設定されています。
この関数は `IS_SYNTHETIC_REQUEST` の値から `demo.synthetic_request` 属性を設定し、すべてのブラウザー側のリクエストスパンにこの属性が含まれるようにします。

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
      // ... その他のイベント計装は簡潔さのために省略。
      new DocumentLoadInstrumentation(),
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

サーバー側では、フロントエンドはログ出力に [Pino](https://getpino.io/) を使用しています。
ロガーは `utils/telemetry/logger.ts` で作成され、`getNodeAutoInstrumentations()` に含まれる Pino 計装が、アクティブなトレースに関連付けられたログレコードを Node.js SDK の `BatchLogRecordProcessor` と OTLP ログエクスポーターを通じて送信します。
`utils/telemetry/InstrumentationMiddleware.ts` の `NextApiHandler` 関数はすべての API リクエストをログに記録し、チェックアウト API ルートは注文の確定と失敗をログに記録します。

```typescript
logger.info(
  {
    [ATTR_HTTP_REQUEST_METHOD]: request.method,
    [ATTR_URL_PATH]: urlPath,
    [ATTR_HTTP_RESPONSE_STATUS_CODE]: httpStatus,
  },
  'API request completed',
);
```

ブラウザー SDK が出力するブラウザーイベントは、イベント名と属性のみを持ち、ボディや重大度テキストは含みません。
ログ UI で読みやすくするために、OpenTelemetry コレクターはログパイプラインで `transform/browser_events` プロセッサーを使用し、イベント名からログボディを設定し、重大度番号から重大度テキストを導出します。

## バゲージ {#baggage}

OpenTelemetry のバゲージは、リクエストがシンセティック（負荷生成ツールからのもの）かどうかを確認するためにフロントエンドで活用されています。
サーバーでページがレンダリングされる際、`pages/_document.tsx` は `synthetic_request` バゲージエントリを読み取ります。
シンセティックリクエストの場合、ブラウザーのエクスポートエンドポイントは frontend-proxy ではなくコレクターの OTLP/HTTP ポートを直接指し、`IS_SYNTHETIC_REQUEST` が `true` に設定されるため、ブラウザー SDK がリクエストスパンに `demo.synthetic_request` 属性を追加します。

バゲージアイテムが設定されているかどうかを判定するには、`propagation` API を使ってバゲージヘッダーを解析し、`baggage` API を使ってエントリーを取得または設定します。

```typescript
const baggage = propagation.getBaggage(context.active());
const isSyntheticRequest =
  baggage?.getEntry('synthetic_request')?.value === 'true';

const otlpTracesEndpoint = isSyntheticRequest
  ? `http://${OTEL_COLLECTOR_HOST}:4318/v1/traces`
  : PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;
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
