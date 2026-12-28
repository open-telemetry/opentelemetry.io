---
title: 通貨サービス
linkTitle: 通貨
aliases: [currencyservice]
default_lang_commit: 045523136fd9fd60ce912cd917f6e3cdc1576f3f
cSpell:ignore: decltype labelkv noexcept nostd oteldemo
---

このサービスは、異なる通貨間で金額を変換する機能を提供します。

[通貨サービスのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/currency/)

## トレース {#traces}

### トレースの初期化 {#initializing-tracing}

OpenTelemetry SDK は `main` から、`tracer_common.h` で定義された `initTracer` 関数を使用して初期化されます。
スパンは OTLP/HTTP エクスポーターを使用し、バッチスパンプロセッサーを経由してエクスポートされます。
この関数は SDK の `TracerProvider` を返すため、サーバー停止時に `main` がシャットダウンを行い、保留中のスパンをフラッシュできます。

```cpp
std::shared_ptr<opentelemetry::sdk::trace::TracerProvider> initTracer()
{
  auto exporter = opentelemetry::exporter::otlp::OtlpHttpExporterFactory::Create();
  auto processor =
      opentelemetry::sdk::trace::BatchSpanProcessorFactory::Create(std::move(exporter), {});
  std::vector<std::unique_ptr<opentelemetry::sdk::trace::SpanProcessor>> processors;
  processors.push_back(std::move(processor));

  auto context =
      opentelemetry::sdk::trace::TracerContextFactory::Create(std::move(processors));
  std::shared_ptr<opentelemetry::sdk::trace::TracerProvider> provider =
      opentelemetry::sdk::trace::TracerProviderFactory::Create(std::move(context));
  std::shared_ptr<opentelemetry::trace::TracerProvider> api_provider = provider;

  // グローバルトレースプロバイダーを設定する
  opentelemetry::trace::Provider::SetTracerProvider(api_provider);

  // グローバルプロパゲーターを設定する
  opentelemetry::context::propagation::GlobalTextMapPropagator::SetGlobalPropagator(
      opentelemetry::nostd::shared_ptr<opentelemetry::context::propagation::TextMapPropagator>(
          new opentelemetry::trace::propagation::HttpTraceContext()));

  return provider;
}
```

エクスポーターはデフォルトオプションで作成されるため、エクスポートエンドポイントは `OTEL_EXPORTER_OTLP_ENDPOINT` 環境変数から読み取られ、エクスポーターがシグナルパス（例: `/v1/traces`）を付加します。

### 新しいスパンの作成 {#create-new-spans}

新しいスパンは `Tracer->StartSpan("spanName", attributes, options)` を使用して作成および開始できます。
スパンを作成したら、`Tracer->WithActiveSpan(span)` を使用してアクティブなコンテキストに配置する必要があります。
`Convert` 関数にこの例があり、スパンに RPC セマンティック規約の属性を設定しています。

```cpp
std::string span_name = "Currency/Convert";
auto span =
    get_tracer("currency")->StartSpan(span_name,
                                  {{semconv::rpc::kRpcSystemName, semconv::rpc::RpcSystemNameValues::kGrpc},
                                   {semconv::rpc::kRpcMethod, "oteldemo.CurrencyService/Convert"},
                                   {semconv::rpc::kRpcResponseStatusCode, "OK"}},
                                  options);
auto scope = get_tracer("currency")->WithActiveSpan(span);
```

コレクターの `transform/sanitize_spans` プロセッサーは `set_semconv_span_name` を使用してセマンティック規約に従いスパン名を変更するため、このスパンは Jaeger では `Currency/Convert` ではなく `oteldemo.CurrencyService/Convert` として表示されます。
元の名前は `original_span_name` 属性に保持されます。

### スパンへの属性の追加 {#adding-attributes-to-spans}

`Span->SetAttribute(key, value)` を使用して、スパンに属性を追加できます。

```cpp
span->SetAttribute("demo.exchange.from", from_code);
span->SetAttribute("demo.exchange.to", to_code);
```

### スパンイベントの追加 {#add-span-events}

スパンイベントの追加は `Span->AddEvent(name)` を使用して行います。

```cpp
span->AddEvent("Conversion successful, response sent back");
```

### スパンステータスの設定 {#set-span-status}

スパンのステータスを適切に `Ok` または `Error` に設定してください。
これは `Span->SetStatus(status)` を使用して行えます。

```cpp
span->SetStatus(StatusCode::kOk);
```

### トレースのコンテキスト伝搬 {#tracing-context-propagation}

C++ では伝搬は自動的に処理されません。
呼び出し元からコンテキストを抽出し、後続のスパンに伝搬コンテキストを注入する必要があります。
`GrpcServerCarrier` クラスは、受信 gRPC リクエストからコンテキストを抽出するメソッドを定義しており、サービスコールの実装で利用されています。

`GrpcServerCarrier` クラスは `tracer_common.h` で次のように定義されています。

```cpp
class GrpcServerCarrier : public opentelemetry::context::propagation::TextMapCarrier
{
public:
  GrpcServerCarrier(ServerContext *context) : context_(context) {}
  GrpcServerCarrier() = default;
  virtual opentelemetry::nostd::string_view Get(
      opentelemetry::nostd::string_view key) const noexcept override
  {
    auto it = context_->client_metadata().find(key.data());
    if (it != context_->client_metadata().end())
    {
      return it->second.data();
    }
    return "";
  }

  virtual void Set(opentelemetry::nostd::string_view key,
                   opentelemetry::nostd::string_view value) noexcept override
  {
   // サーバーでは不要
  }

  ServerContext *context_;
};
```

このクラスは `Convert` メソッドで利用され、コンテキストを抽出し、新しいスパンの作成時に使用される適切なコンテキストを含む `StartSpanOptions` オブジェクトを作成します。

```cpp
StartSpanOptions options;
options.kind = SpanKind::kServer;
GrpcServerCarrier carrier(context);

auto prop        = context::propagation::GlobalTextMapPropagator::GetGlobalPropagator();
auto current_ctx = context::RuntimeContext::GetCurrent();
auto new_context = prop->Extract(carrier, current_ctx);
options.parent   = GetSpan(new_context)->GetContext();
```

## メトリクス {#metrics}

### メトリクスの初期化 {#initializing-metrics}

OpenTelemetry の `MeterProvider` は `main()` から、`meter_common.h` で定義された `initMeter()` 関数を使用して初期化されます。
メトリクスは OTLP/HTTP エクスポーターを使用し、定期エクスポートメトリクスリーダーを経由してエクスポートされます。
この関数は SDK の `MeterProvider` を返すため、サーバー停止時に `main` がフラッシュおよびシャットダウンを行えます。

```cpp
std::shared_ptr<metric_sdk::MeterProvider> initMeter()
{
  // MetricExporter を構築する
  otlp_exporter::OtlpHttpMetricExporterOptions otlpOptions;
  auto exporter = otlp_exporter::OtlpHttpMetricExporterFactory::Create(otlpOptions);

  // MeterProvider と Reader を構築する
  metric_sdk::PeriodicExportingMetricReaderOptions options;
  std::unique_ptr<metric_sdk::MetricReader> reader{
      new metric_sdk::PeriodicExportingMetricReader(std::move(exporter), options) };
  auto provider = std::make_shared<metric_sdk::MeterProvider>();
  provider->AddMetricReader(std::move(reader));
  std::shared_ptr<metrics_api::MeterProvider> api_provider = provider;
  metrics_api::Provider::SetMeterProvider(api_provider);
  return provider;
}
```

### IntCounter の開始 {#starting-intcounter}

グローバル変数 `currency_counter` は `main()` で `initIntCounter()` 関数を呼び出して初期化されます。
この関数は `meter_common.h` で定義されています。

```cpp
currency_counter = initIntCounter("demo.exchange.conversions", version);
```

この関数は指定された名前に `_counter` を付加するため、カウンターの名前は `demo.exchange.conversions_counter` になります。

```cpp
nostd::unique_ptr<metrics_api::Counter<uint64_t>> initIntCounter(std::string name, std::string version)
{
  std::string counter_name = name + "_counter";
  auto provider = metrics_api::Provider::GetMeterProvider();
  nostd::shared_ptr<metrics_api::Meter> meter = provider->GetMeter(name, version);
  auto int_counter = meter->CreateUInt64Counter(counter_name);
  return int_counter;
}
```

### 通貨変換リクエストのカウント {#counting-currency-conversion-requests}

`CurrencyCounter()` メソッドは次のように実装されています。

```cpp
void CurrencyCounter(const std::string& to_code)
{
    std::map<std::string, std::string> labels = { {"demo.exchange.to", to_code} };
    auto labelkv = common::KeyValueIterableView<decltype(labels)>{ labels };
    currency_counter->Add(1, labelkv);
}
```

`Convert()` 関数が呼び出されるたびに、`to_code` として受信した通貨コードが変換のカウントに使用され、`demo.exchange.to` 属性として記録されます。

```cpp
CurrencyCounter(to_code);
```

## ログ {#logs}

OpenTelemetry の `LoggerProvider` は `main()` から、`logger_common.h` で定義された `initLogger()` 関数を使用して初期化されます。
ログレコードは OTLP/HTTP エクスポーターを使用し、バッチログレコードプロセッサーを経由してエクスポートされます。
この関数は SDK の `LoggerProvider` を返すため、サーバー停止時に `main` がシャットダウンを行い、保留中のログレコードをフラッシュできます。

```cpp
std::shared_ptr<logs_sdk::LoggerProvider> initLogger() {
  otlp::OtlpHttpLogRecordExporterOptions loggerOptions;
  auto exporter  = otlp::OtlpHttpLogRecordExporterFactory::Create(loggerOptions);
  auto processor = logs_sdk::BatchLogRecordProcessorFactory::Create(std::move(exporter), {});
  std::vector<std::unique_ptr<logs_sdk::LogRecordProcessor>> processors;
  processors.push_back(std::move(processor));
  auto context = logs_sdk::LoggerContextFactory::Create(std::move(processors));
  std::shared_ptr<logs_sdk::LoggerProvider> provider =
      logs_sdk::LoggerProviderFactory::Create(std::move(context));
  std::shared_ptr<logs::LoggerProvider> api_provider = provider;
  opentelemetry::logs::Provider::SetLoggerProvider(api_provider);
  return provider;
}
```

### LoggerProvider の使用 {#using-the-loggerprovider}

初期化された Logger Provider は `server.cpp` の `main` から呼び出されます。

```cpp
logger = getLogger(name);
```

取得したロガーはグローバル変数 `logger` に代入されます。

```cpp
nostd::shared_ptr<opentelemetry::logs::Logger> logger;
```

これはコード内でログ出力が必要なときに使用されます。
各ログレコードにはイベント名、明示的なタイムスタンプ、メッセージ、および必要に応じて属性が含まれます。

```cpp
logger->Info(eventName("currency.conversion"), std::chrono::system_clock::now(),
             "Conversion successful",
             opentelemetry::common::MakeAttributes(
                 {{"demo.exchange.from", from_code.c_str()},
                  {"demo.exchange.to", to_code.c_str()}}));
```

`eventName()` ヘルパーはイベント名を `EventId` でラップします。

```cpp
EventId eventName(nostd::string_view name) {
  // OTLP エクスポーターは数値の EventId を無視し、イベント名のみをエクスポートする。
  // C++ API の要件を満たすために 0 を使用し、C++ SDK がガイダンスを提供した際に再検討する。
  return EventId{0, name};
}
```

このサービスは以下のイベント名でログレコードを出力します。

- `currency.get_supported_currencies`: サポート対象の通貨が取得された。
- `currency.conversion`: 変換が成功した。
- `currency.conversion_failed`: 変換が失敗した（`Error` の重大度でログに記録される）。
- `currency.server.ip_overwrite`: `IPV6_ENABLED` が `true` のため、リスニングアドレスが `[::]` に変更された。
- `currency.server.started`: gRPC サーバーが起動した。
- `currency.server.stopping`: サーバーが `SIGINT` または `SIGTERM` を受信し、シャットダウン中である。
