---
title: Email Service
linkTitle: Email
aliases: [emailservice]
cSpell:ignore: ofrep sinatra
---

This service will send a confirmation email to the user when an order is placed.

[Email service source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/email/)

## Initializing Tracing

You will need to require the core OpenTelemetry SDK and exporter Ruby gems, as
well as any gem that will be needed for auto-instrumentation libraries (ie:
Sinatra)

```ruby
require "opentelemetry/sdk"
require "opentelemetry/exporter/otlp"
require "opentelemetry/instrumentation/sinatra"
```

The Ruby SDK uses OpenTelemetry standard environment variables to configure OTLP
export, resource attributes, and service name automatically. When initializing
the OpenTelemetry SDK, you will also specify which auto-instrumentation
libraries to leverage (ie: Sinatra)

```ruby
OpenTelemetry::SDK.configure do |c|
  c.use "OpenTelemetry::Instrumentation::Sinatra"
end
```

## Traces

### Add attributes to auto-instrumented spans

Within the execution of auto-instrumented code you can get current span from
context.

```ruby
current_span = OpenTelemetry::Trace.current_span
```

Adding multiple attributes to a span is accomplished using `add_attributes` on
the span object.

```ruby
current_span.add_attributes({
  "demo.order.id" => data.order.order_id,
})
```

Adding only a single attribute can be accomplished using `set_attribute` on the
span object.

```ruby
span.set_attribute("demo.order.id", data.order.order_id)
```

### Create new spans

New spans can be created and placed into active context using `in_span` from an
OpenTelemetry Tracer object. When used in conjunction with a `do..end` block,
the span will automatically be ended when the block ends execution.

```ruby
tracer = OpenTelemetry.tracer_provider.tracer('email')
tracer.in_span("send_email") do |span|
  # logic in context of span here
end
```

## Metrics

### Initializing Metrics

The OpenTelemetry Metrics SDK and OTLP metrics exporter are initialized at root
level in the `email_server.rb` file. You first need the `require` statements to
access them.

```ruby
require "opentelemetry-metrics-sdk"
require "opentelemetry-exporter-otlp-metrics"
```

The Ruby SDK uses OpenTelemetry standard environment variables to configure OTLP
export, resource attributes, and service name automatically. When initializing
the OpenTelemetry Metrics SDK, you also need to configure a meter provider and a
metric reader.

```ruby
otlp_metric_exporter = OpenTelemetry::Exporter::OTLP::Metrics::MetricsExporter.new
OpenTelemetry.meter_provider.add_metric_reader(otlp_metric_exporter)
meter = OpenTelemetry.meter_provider.meter("email")
```

With the meter provider you now have access to the meter, which can be used to
create a global metric (ie: `counter`).

```ruby
$confirmation_counter = meter.create_counter("demo.notification.confirmations", unit: "1", description: "Counts the number of order confirmation emails sent")
```

### Custom metrics

The following custom metric is currently available:

- `demo.notification.confirmations`: Cumulative count of number of order
  confirmation emails sent

## Logs

### Initializing logs

The OpenTelemetry Logs SDK and OTLP logs exporter are initialized at root level
in the `email_server.rb` file. You first need the `require` statements to access
them.

```ruby
require "opentelemetry-logs-sdk"
require "opentelemetry-exporter-otlp-logs"
```

The Ruby SDK uses OpenTelemetry standard environment variables to configure OTLP
export, resource attributes, and service name automatically. When initializing
the OpenTelemetry Logs SDK, you need a logger provider to create a global
logger.

```ruby
$logger = OpenTelemetry.logger_provider.logger(name: 'email')
```

### Emitting structured logs

You can use the logger’s `on_emit` method to write structured logs. Include
`severity_text` (e.g., `INFO`, `ERROR`), a human-readable `body`, an
`event_name` that identifies the kind of event, and a `demo.order.id` attribute
that may help querying the logs later.

```ruby
$logger.on_emit(
  timestamp: Time.now,
  severity_text: 'INFO',
  body: 'Order confirmation email sent',
  attributes: { 'demo.order.id' => data.order.order_id },
  event_name: 'email.confirmation_sent',
)
```

## Feature flags

The service reads the `emailMemoryLeak` [feature flag](../../feature-flags/)
through the OpenFeature SDK. The `FLAGD_PROTOCOL` environment variable selects
how the service connects to flagd: the flagd gRPC provider (`grpc`, the default)
or the OFREP provider (`ofrep`), which uses `FLAGD_HOST` and `FLAGD_OFREP_PORT`.

The flag is evaluated inside the `send_email` span. The OFREP provider requires
a targeting key, so the order ID is passed in the evaluation context:

```ruby
evaluation_context = OpenFeature::SDK::EvaluationContext.new(targeting_key: data.order.order_id)
client.fetch_integer_value(flag_key: "emailMemoryLeak", default_value: 0, evaluation_context: evaluation_context)
```
