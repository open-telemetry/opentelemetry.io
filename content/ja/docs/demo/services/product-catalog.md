---
title: 商品カタログサービス
linkTitle: 商品カタログ
aliases: [productcatalogservice]
default_lang_commit: 43574a9dc45554efd0db0dc013b15cc681a82a2b
# prettier-ignore
cSpell:ignore: otelcodes otelgrpc otelslog otlploghttp otlpmetrichttp otlptracehttp sdklog sdkmetric sdktrace sprintf
---

このサービスは、商品に関する情報を返す役割を担っています。
すべての商品の取得、特定の商品の検索、または個別の商品の詳細を返すために使用できます。

このサービスでは、後述のとおり OpenTelemetry SDK を手動でセットアップしています。
[チェックアウトサービス](../checkout/)は、デモに含まれるもう 1 つの Go サービスです。
こちらはかわりに [`otelc`](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation) を使ってコンパイル時に計装されるため、これら 2 つのサービスで Go における 2 通りの計装方式（SDK の手動初期化と `otelc`）を実演しています。

[商品カタログサービスのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/product-catalog/)

## OpenTelemetry SDK の初期化 {#opentelemetry-sdk-initialization}

OpenTelemetry SDK は、`otel.go` ファイル内のコードで手動構成されています。
`initOpenTelemetry` 関数はグローバルプロパゲーターを設定し、共通のリソースを構築して、トレーサー、メーター、ロガーの各プロバイダーを初期化します。
そして、すべてのプロバイダーをシャットダウンする単一の関数を返します。

```go
func initOpenTelemetry(ctx context.Context) (func(context.Context) error, error) {
    var shutdownFuncs []func(context.Context) error
    shutdown := func(ctx context.Context) error {
        var err error
        for _, fn := range shutdownFuncs {
            err = errors.Join(err, fn(ctx))
        }
        return err
    }

    otel.SetTextMapPropagator(propagation.NewCompositeTextMapPropagator(
        propagation.TraceContext{},
        propagation.Baggage{},
    ))

    res := initResource(ctx)

    tp, err := initTracerProvider(ctx, res)
    if err != nil {
        return shutdown, err
    }
    shutdownFuncs = append(shutdownFuncs, tp.Shutdown)

    mp, err := initMeterProvider(ctx, res)
    if err != nil {
        return shutdown, err
    }
    shutdownFuncs = append(shutdownFuncs, mp.Shutdown)

    lp, err := initLoggerProvider(ctx, res)
    if err != nil {
        return shutdown, err
    }
    shutdownFuncs = append(shutdownFuncs, lp.Shutdown)

    return shutdown, nil
}
```

すべてのエクスポーターは OTLP/HTTP を使用し、標準の `OTEL_EXPORTER_OTLP_*` 環境変数で構成されるため、エンドポイントやプロトコルはサービス内にハードコードされていません。

### リソース {#resource}

リソースは、`OTEL_RESOURCE_ATTRIBUTES` および `OTEL_SERVICE_NAME` 環境変数と、テレメトリー SDK、コンテナ、ホスト、OS、プロセスの各リソース検出器から構築されます。
同じリソースがすべてのプロバイダーで共有されます。

```go
func initResource(ctx context.Context) *resource.Resource {
    res, err := resource.New(ctx,
        resource.WithFromEnv(),
        resource.WithTelemetrySDK(),
        resource.WithContainer(),
        resource.WithHost(),
        resource.WithOS(),
        resource.WithProcess(),
    )
    if err != nil {
        logger.Warn("Built partial OpenTelemetry resource", slog.Any("error", err))
    }
    if res == nil {
        res = resource.Default()
    }
    return res
}
```

### シャットダウン {#shutdown}

すべてのテレメトリーが確実にエクスポートされるよう、サービスのシャットダウン時にプロバイダーをシャットダウンすることを推奨します。
このサービスでは、`main` の遅延関数の中で `initOpenTelemetry` が返すシャットダウン関数を呼び出しています。

```go
shutdownOTel, err := initOpenTelemetry(ctx)
if err != nil {
    logger.Error(fmt.Sprintf("Failed to initialize OpenTelemetry SDK: %v", err))
    os.Exit(1)
}
defer func() {
    if err := shutdownOTel(ctx); err != nil {
        logger.Error(fmt.Sprintf("Error shutting down OpenTelemetry SDK: %v", err))
    }
    logger.Info("Shutdown OpenTelemetry SDK")
}()
```

## トレース {#traces}

### トレースの初期化 {#initializing-tracing}

トレーサープロバイダーは `initTracerProvider` 関数で作成され、この関数では OTLP/HTTP トレースエクスポーターとバッチスパンプロセッサーを組み合わせて使用します。

```go
func initTracerProvider(ctx context.Context, res *resource.Resource) (*sdktrace.TracerProvider, error) {
    exporter, err := otlptracehttp.New(ctx)
    if err != nil {
        return nil, fmt.Errorf("creating OTLP trace exporter: %w", err)
    }
    tp := sdktrace.NewTracerProvider(
        sdktrace.WithBatcher(exporter),
        sdktrace.WithResource(res),
    )
    otel.SetTracerProvider(tp)
    return tp, nil
}
```

### gRPC 自動計装の追加 {#adding-grpc-auto-instrumentation}

このサービスは gRPC リクエストを受信しており、それらは `main` 関数で gRPC サーバーの作成時に計装されます。
ヘルスチェックリクエストはスパンを生成しないようフィルターで除外しています。

```go
srv := grpc.NewServer(
    grpc.StatsHandler(otelgrpc.NewServerHandler(
        otelgrpc.WithFilter(filters.Not(filters.HealthCheck())),
    )),
)
```

### 自動計装されたスパンへの属性の追加 {#add-attributes-to-auto-instrumented-spans}

自動計装されたコードの実行中に、コンテキストから現在のスパンを取得できます。

```go
span := trace.SpanFromContext(ctx)
```

スパンへの属性の追加は、スパンオブジェクトの `SetAttributes` を使用して行います。
`GetProduct` 関数では、商品 ID の属性がスパンに追加されます。

```go
span.SetAttributes(
    attribute.String("demo.product.id", req.Id),
)
```

### スパンステータスの設定 {#setting-span-status}

このサービスは、フィーチャーフラグに基づいてエラー状態を捕捉して処理できます。
エラー状態の場合、スパンオブジェクトの `SetStatus` を使用してスパンステータスが適切に設定されます。
これは `GetProduct` 関数で確認できます。

```go
msg := fmt.Sprintf("failed to query product: %v", dbErr)
span.SetStatus(otelcodes.Error, msg)
```

### スパンイベントの追加 {#add-span-events}

スパンイベントの追加は、スパンオブジェクトの `AddEvent` を使用して行います。
`GetProduct` 関数では、エラーを処理したとき、または商品が正常に見つかったときにスパンイベントが追加されます。

```go
span.AddEvent(msg)
```

## メトリクス {#metrics}

### メトリクスの初期化 {#initializing-metrics}

メータープロバイダーは `initMeterProvider` 関数で作成され、この関数では OTLP/HTTP メトリクスエクスポーターと定期リーダーを組み合わせて使用します。

```go
func initMeterProvider(ctx context.Context, res *resource.Resource) (*sdkmetric.MeterProvider, error) {
    exporter, err := otlpmetrichttp.New(ctx)
    if err != nil {
        return nil, fmt.Errorf("creating OTLP metric exporter: %w", err)
    }
    mp := sdkmetric.NewMeterProvider(
        sdkmetric.WithReader(sdkmetric.NewPeriodicReader(exporter)),
        sdkmetric.WithResource(res),
    )
    otel.SetMeterProvider(mp)
    return mp, nil
}
```

メトリクスのテンポラリティとデフォルトのヒストグラム集約は、`OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE` および `OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION` 環境変数で設定できます。

### Go ランタイム自動計装の追加 {#adding-golang-runtime-auto-instrumentation}

Go ランタイムは `main` 関数で計装されます。

```go
err = runtime.Start(runtime.WithMinimumReadMemStatsInterval(time.Second))
if err != nil {
    logger.Error(err.Error())
}
```

## ログ {#logs}

OpenTelemetry Collector にログを送信するには 2 つの方法があります。

- Collector に直接送信する
- ファイルまたは `stdout` を経由する

これら両方のアプローチの使用方法は、[手動計装](/docs/languages/go/instrumentation/)ドキュメントの[ログ](/docs/languages/go/instrumentation/#logs)セクションに記載されています。

商品カタログサービスは、ログを Collector に直接送信します。
ログの送信には、構造化ログを出力する `slog` ログパッケージにつなぐログブリッジを使用しています。

### LoggerProvider の初期化 {#loggerprovider-initialization}

ロガープロバイダーは `initLoggerProvider` 関数で作成され、この関数では OTLP/HTTP ログエクスポーターとバッチログレコードプロセッサーを組み合わせて使用します。

```go
func initLoggerProvider(ctx context.Context, res *resource.Resource) (*sdklog.LoggerProvider, error) {
    exporter, err := otlploghttp.New(ctx)
    if err != nil {
        return nil, fmt.Errorf("creating OTLP log exporter: %w", err)
    }
    lp := sdklog.NewLoggerProvider(
        sdklog.WithProcessor(sdklog.NewBatchProcessor(exporter)),
        sdklog.WithResource(res),
    )
    global.SetLoggerProvider(lp)
    return lp, nil
}
```

### ログ機能 {#logging-functionality}

このサービスは `slog` パッケージ用のログブリッジを使用して Collector にログを送信します。
ログは構造化された形式で出力されます。

まず、ロガーを初期化します。

```go
var logger *slog.Logger

func init() {
    logger = otelslog.NewLogger("product-catalog")
}
```

ロガーに渡す前に、出力をフォーマットするために `fmt.Sprintf` を使用していることに注目してください。

```go
logger.Info(fmt.Sprintf("Product Catalog gRPC server started on port: %s", port))
logger.Error(fmt.Sprintf("Error shutting down OpenTelemetry SDK: %v", err))
```

`slog` を使用する利点は、出力に追加の属性を付与できることです。
次の例では `demo.product.name` と `demo.product.id` の属性を付与しています。
これにより、ログ出力の一部としてこれらを表示・解析でき、Grafana で個別のカラムとして表示しやすくなります。

```go
logger.LogAttrs(
    ctx,
    slog.LevelInfo, fmt.Sprintf("Product found: %s (%s) in %d ms", found.Name, req.Id, elapsed.Milliseconds()),
    slog.String("demo.product.name", found.Name),
    slog.String("demo.product.id", req.Id),
)
```
