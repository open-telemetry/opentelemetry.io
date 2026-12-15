---
title: チェックアウトサービス
linkTitle: チェックアウト
aliases: [checkoutservice]
default_lang_commit: ee4432b2616388953be73097ca6742e339ba817a
drifted_from_default: true
cSpell:ignore: otelslog
---

このサービスはユーザーからのチェックアウト注文を処理する役割を担います。
チェックアウトサービスは注文を処理するために他の多くのサービスを呼び出します。
このサービスは OpenTelemetry Go のコンパイル時計装ツールである `otelc` によってコンパイル時に計装されます。

[チェックアウトサービスのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/checkout/)

## 計装アプローチ {#instrumentation-approach}

このサービスは、OpenTelemetry Go のコンパイル時計装ツールである [`otelc`](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation) を使用して、Go アプリケーションをコンパイル時に計装する方法を示しています。
[商品カタログサービス](../product-catalog/)はデモに含まれるもう1つの Go サービスです。
商品カタログサービスは OpenTelemetry SDK を手動でセットアップするため、2つのサービスを合わせると、Go の計装で `otelc` を使う方法と SDK を手動でインスタンス化する方法の両方を確認できます。

チェックアウトサービスの Dockerfile は `go build` のかわりに `go tool otelc go build` でバイナリをビルドします。
コンパイル時に `otelc` は以下を行います。

- OpenTelemetry SDK を初期化し、プロセス終了時にシャットダウンします。
  このサービスには `initTracerProvider`、`initMeterProvider`、`initLoggerProvider` やリソースセットアップのコードはなく、`defer` による `Shutdown()` の呼び出しもありません。
- gRPC サーバーとクライアント、および `net/http` クライアントを計装します。
- Go ランタイムメトリクスを登録します。
- `log/slog` の出力にトレース ID とスパン ID を追加します。

`otelc` はサービスの `go.mod` で `tool` 依存として宣言されています。
計装は `OTEL_EXPORTER_OTLP_ENDPOINT` などの標準的な `OTEL_*` 環境変数を通じて設定されます。

`otelc` が置き換えないコードはサービスに残ります。
カスタムスパンの作成、属性やイベントの追加を行う OpenTelemetry API 呼び出しと、[ログ](#logs)で説明するログブリッジです。

## トレース {#traces}

### gRPC と HTTP の計装 {#instrumenting-grpc-and-http}

gRPC サーバー、送信 gRPC クライアント、および送信 HTTP クライアントには計装コードは不要です。
`otelc` がコンパイル時にそれらを計装するため、サーバーとクライアントは OpenTelemetry のオプションやラッパーなしで作成されます。

```go
srv := grpc.NewServer()
```

```go
svc.httpClient = &http.Client{}
```

### OpenTelemetry API によるスパンの作成 {#creating-spans-with-the-opentelemetry-api}

`otelc` で計装しても、独自のスパンを作成することは可能です。
このサービスはグローバルトレーサープロバイダーからトレーサーを取得します。
グローバルトレーサープロバイダーはプロセス開始時に `otelc` がセットアップします。

```go
tracer = otel.Tracer("checkout")
```

スパンは `tracer.Start` を使用して作成されます。
以下は、このサービスが `prepareOrderItemsAndShippingQuoteFromCart` スパンと Kafka プロデューサースパンを作成する方法です。

```go
ctx, span := tracer.Start(ctx, "prepareOrderItemsAndShippingQuoteFromCart")
defer span.End()
```

Kafka プロデューサーは `otelc` によって計装されません。
このサービスはプロデューサースパンを作成し、グローバルプロパゲーターを使用して Kafka メッセージヘッダーにトレースコンテキストを注入します。

### スパンへの属性の追加 {#add-attributes-to-spans}

計装されたコードの実行中に、コンテキストから現在のスパンを取得できます。

```go
span := trace.SpanFromContext(ctx)
```

スパンへの属性の追加は、スパンオブジェクトの `SetAttributes` を使用して行います。
`PlaceOrder` 関数ではいくつかの属性がスパンに追加されます。

```go
span.SetAttributes(
    attribute.String("demo.order.id", orderID.String()),
    attribute.Float64("demo.shipping.amount", shippingCostFloat),
    attribute.Float64("demo.order.amount", totalPriceFloat),
    attribute.Int("demo.order.items.count", len(prep.orderItems)),
    shippingTrackingAttribute,
)
```

### スパンイベントの追加 {#add-span-events}

スパンイベントの追加は、スパンオブジェクトの `AddEvent` を使用して行います。
`PlaceOrder` 関数ではいくつかのスパンイベントが追加されます。
属性を伴うイベントもあれば、そうでないものもあります。

属性なしのスパンイベントの追加:

```go
span.AddEvent("prepared")
```

属性付きのスパンイベントの追加:

```go
span.AddEvent("charged",
    trace.WithAttributes(attribute.String("demo.payment.transaction.id", txID)))
```

## メトリクス {#metrics}

このサービスにはメトリクスのセットアップコードはありません。
`otelc` がコンパイル時にメータープロバイダーを初期化し、Go ランタイムメトリクスを登録するため、このサービスは `runtime.Start()` や `MeterProvider.Shutdown()` を呼び出しません。

## ログ {#logs}

OpenTelemetry Collector にログを送信するには2つの方法があります。

- Collector に直接送信する
- ファイルまたは `stdout` を経由する

これらのアプローチの使用方法を記載したドキュメントは、[手動計装](/docs/languages/go/instrumentation/)ドキュメントの[ログ](/docs/languages/go/instrumentation/#logs)セクションにあります。

チェックアウトサービスはログを Collector に直接送信し、ログブリッジを使用して `slog` ロギングパッケージにブリッジし、構造化ログを出力します。

ログブリッジは `otelc` を使用する場合でも引き続き必要です。
`otelc` の `log/slog` 計装はログ出力にトレース ID とスパン ID を追加するだけで、OTLP 経由でログをエクスポートしません。
[opentelemetry-go-compile-instrumentation#1414](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/issues/1414) を参照してください。

### ロギング機能 {#logging-functionality}

ログは `slog` パッケージを使用して構造化されたフォーマットで出力されます。

まず、ロガーを初期化します。

```go
logger *slog.Logger
logger = otelslog.NewLogger("checkout")
slog.SetDefault(logger)
```

ロガーに送信する前に出力をフォーマットするために `fmt.Sprintf` を使用していることに注意してください。

```go
logger.Info(fmt.Sprintf("starting to listen on tcp: %q", lis.Addr().String()))
logger.Error(fmt.Sprintf("Failed to write message: %+v", err))
```

`slog` を使用する利点は、出力に追加の属性を付与できることです。
次の例では注文 ID、配送料、合計金額、ユーザー ID などのいくつかの属性を付与しています。
これにより、ログ出力の一部としてこれらを確認・解析できるようになり、Grafana で別々のカラムとして表示しやすくなります。

```go
logger.LogAttrs(
    ctx,
    slog.LevelInfo,
    fmt.Sprintf(
        "Order placed: %s, %d distinct items, total %.2f %s in %d ms",
        orderID.String(),
        len(prep.orderItems),
        totalPriceFloat,
        req.UserCurrency,
        time.Since(start).Milliseconds(),
    ),
    slog.String("demo.order.id", orderID.String()),
    slog.Float64("demo.shipping.amount", shippingCostFloat),
    slog.Float64("demo.order.amount", totalPriceFloat),
    slog.Int("demo.order.items.count", len(prep.orderItems)),
    slog.String("demo.shipping.tracking.id", shippingTrackingID),
    slog.String("user.id", req.UserId),
)
```
