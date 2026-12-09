---
title: Currency Service
linkTitle: Currency
aliases: [currencyservice]
cSpell:ignore: decltype labelkv noexcept nostd oteldemo
---

This service provides functionality to convert amounts between different
currencies.

[Currency service source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/currency/)

## Traces

### Initializing Tracing

The OpenTelemetry SDK is initialized from `main` using the `initTracer` function
defined in `tracer_common.h`. Spans are exported using the OTLP/HTTP exporter
through a batch span processor. The function returns the SDK `TracerProvider` so
that `main` can shut it down, flushing any pending spans, when the server stops.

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

  // Set the global trace provider
  opentelemetry::trace::Provider::SetTracerProvider(api_provider);

  // set global propagator
  opentelemetry::context::propagation::GlobalTextMapPropagator::SetGlobalPropagator(
      opentelemetry::nostd::shared_ptr<opentelemetry::context::propagation::TextMapPropagator>(
          new opentelemetry::trace::propagation::HttpTraceContext()));

  return provider;
}
```

The exporter is created with default options, so the export endpoint is read
from the `OTEL_EXPORTER_OTLP_ENDPOINT` environment variable and the exporter
appends the signal path (for example, `/v1/traces`).

### Create new spans

New spans can be created and started using
`Tracer->StartSpan("spanName", attributes, options)`. After a span is created
you need to start and put it into active context using
`Tracer->WithActiveSpan(span)`. You can find an example of this in the `Convert`
function, which sets RPC semantic convention attributes on the span.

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

The Collector's `transform/sanitize_spans` processor renames spans according to
the semantic conventions using `set_semconv_span_name`, so this span appears in
Jaeger as `oteldemo.CurrencyService/Convert` rather than `Currency/Convert`. The
original name is kept in the `original_span_name` attribute.

### Adding attributes to spans

You can add an attribute to a span using `Span->SetAttribute(key, value)`.

```cpp
span->SetAttribute("demo.exchange.from", from_code);
span->SetAttribute("demo.exchange.to", to_code);
```

### Add span events

Adding span events is accomplished using `Span->AddEvent(name)`.

```cpp
span->AddEvent("Conversion successful, response sent back");
```

### Set span status

Make sure to set your span status to `Ok`, or `Error` accordingly. You can do
this using `Span->SetStatus(status)`

```cpp
span->SetStatus(StatusCode::kOk);
```

### Tracing context propagation

In C++ propagation is not automatically handled. You need to extract it from the
caller and inject the propagation context into subsequent spans. The
`GrpcServerCarrier` class defines a method to extract context from inbound gRPC
requests which is leveraged in the service call implementations.

The `GrpcServerCarrier` class is defined in `tracer_common.h` as follows:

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
   // Not required for server
  }

  ServerContext *context_;
};
```

This class is leveraged in the `Convert` method to extract context and create a
`StartSpanOptions` object to contain the right context which is used when
creating new spans.

```cpp
StartSpanOptions options;
options.kind = SpanKind::kServer;
GrpcServerCarrier carrier(context);

auto prop        = context::propagation::GlobalTextMapPropagator::GetGlobalPropagator();
auto current_ctx = context::RuntimeContext::GetCurrent();
auto new_context = prop->Extract(carrier, current_ctx);
options.parent   = GetSpan(new_context)->GetContext();
```

## Metrics

### Initializing Metrics

The OpenTelemetry `MeterProvider` is initialized from `main()` using the
`initMeter()` function defined in `meter_common.h`. Metrics are exported using
the OTLP/HTTP exporter through a periodic exporting metric reader. The function
returns the SDK `MeterProvider` so that `main` can flush and shut it down when
the server stops.

```cpp
std::shared_ptr<metric_sdk::MeterProvider> initMeter()
{
  // Build MetricExporter
  otlp_exporter::OtlpHttpMetricExporterOptions otlpOptions;
  auto exporter = otlp_exporter::OtlpHttpMetricExporterFactory::Create(otlpOptions);

  // Build MeterProvider and Reader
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

### Starting IntCounter

A global `currency_counter` variable is initialized in `main()` by calling the
function `initIntCounter()` defined in `meter_common.h`:

```cpp
currency_counter = initIntCounter("demo.exchange.conversions", version);
```

The function appends `_counter` to the given name, so the counter is named
`demo.exchange.conversions_counter`.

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

### Counting currency conversion requests

The method `CurrencyCounter()` is implemented as follows:

```cpp
void CurrencyCounter(const std::string& to_code)
{
    std::map<std::string, std::string> labels = { {"demo.exchange.to", to_code} };
    auto labelkv = common::KeyValueIterableView<decltype(labels)>{ labels };
    currency_counter->Add(1, labelkv);
}
```

Every time the function `Convert()` is called, the currency code received as
`to_code` is used to count the conversions, recorded as the `demo.exchange.to`
attribute.

```cpp
CurrencyCounter(to_code);
```

## Logs

The OpenTelemetry `LoggerProvider` is initialized from `main()` using the
`initLogger()` function defined in `logger_common.h`. Log records are exported
using the OTLP/HTTP exporter through a batch log record processor. The function
returns the SDK `LoggerProvider` so that `main` can shut it down, flushing any
pending log records, when the server stops.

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

### Using the LoggerProvider

The initialized Logger Provider is called from `main` in `server.cpp`:

```cpp
logger = getLogger(name);
```

It assigns the logger to a global variable called `logger`:

```cpp
nostd::shared_ptr<opentelemetry::logs::Logger> logger;
```

Which is then used throughout the code whenever we need to log a line. Each log
record carries an event name, an explicit timestamp, a message and, where
relevant, attributes:

```cpp
logger->Info(eventName("currency.conversion"), std::chrono::system_clock::now(),
             "Conversion successful",
             opentelemetry::common::MakeAttributes(
                 {{"demo.exchange.from", from_code.c_str()},
                  {"demo.exchange.to", to_code.c_str()}}));
```

The `eventName()` helper wraps the event name in an `EventId`:

```cpp
EventId eventName(nostd::string_view name) {
  // The OTLP exporter ignores the numeric EventId and exports only the event name.
  // Use 0 to satisfy the C++ API; revisit when the C++ SDK provides guidance.
  return EventId{0, name};
}
```

The service emits log records with the following event names:

- `currency.get_supported_currencies`: supported currencies were retrieved.
- `currency.conversion`: a conversion succeeded.
- `currency.conversion_failed`: a conversion failed (logged at `Error`
  severity).
- `currency.server.ip_overwrite`: the listening address was changed to `[::]`
  because `IPV6_ENABLED` is `true`.
- `currency.server.started`: the gRPC server started.
- `currency.server.stopping`: the server received `SIGINT` or `SIGTERM` and is
  shutting down.
