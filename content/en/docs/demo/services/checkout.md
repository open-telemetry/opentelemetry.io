---
title: Checkout Service
linkTitle: Checkout
aliases: [checkoutservice]
# prettier-ignore
cSpell:ignore: ldflags OFREP otelc otelhooks otelslog PLAINTEXT sarama SASL SCRAM semconv
---

This service is responsible to process a checkout order from the user. The
checkout service will call many other services in order to process an order.

[Checkout service source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/checkout/)

## Compile-time instrumentation

This service uses
[Go compile-time instrumentation](/docs/zero-code/go/compile-time/) (`otelc`),
so it doesn't initialize the OpenTelemetry SDK or wire up instrumentation
libraries in its source code. The `otelc` tool is declared as a `tool`
dependency in the service's `go.mod`, and the Docker image is built by wrapping
`go build` with it:

```dockerfile
RUN CGO_ENABLED=0 GOOS=linux go tool otelc go build -ldflags "-s -w" -o checkout main.go
```

During the build, `otelc` injects the OpenTelemetry SDK setup and the
instrumentation for the
[supported libraries](/docs/zero-code/go/compile-time/supported-libraries/) that
the service uses. At runtime, the SDK is configured through the standard
OpenTelemetry environment variables, such as `OTEL_SERVICE_NAME`,
`OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_PROTOCOL`, and
`OTEL_RESOURCE_ATTRIBUTES`, and buffered telemetry is flushed when the service
shuts down.

The service code only uses the OpenTelemetry API and the `otelslog` log bridge,
through the global providers that `otelc` sets up, to add its own spans,
attributes, events, and logs.

## Traces

### gRPC and HTTP auto-instrumentation

The gRPC server and the gRPC clients used to call the cart, currency, payment,
and product catalog services are instrumented by `otelc`, so they are created
without any OpenTelemetry options:

```go
srv := grpc.NewServer()
```

```go
func mustCreateClient(svcAddr string) *grpc.ClientConn {
    c, err := grpc.NewClient(svcAddr,
        grpc.WithTransportCredentials(insecure.NewCredentials()),
    )
    // ...
}
```

The calls to the shipping and email services use the standard `net/http` client,
which `otelc` also instruments. Trace context is propagated on all of these
outgoing calls.

### Add attributes to auto-instrumented spans

Within the execution of auto-instrumented code you can get current span from
context.

```go
span := trace.SpanFromContext(ctx)
```

Adding attributes to a span is accomplished using `SetAttributes` on the span
object. In the `PlaceOrder` function several attributes are added to the span.

```go
span.SetAttributes(
    attribute.String("demo.order.id", orderID.String()),
    attribute.Float64("demo.shipping.amount", shippingCostFloat),
    attribute.Float64("demo.order.amount", totalPriceFloat),
    attribute.Int("demo.order.items.count", len(prep.orderItems)),
    shippingTrackingAttribute,
)
```

### Add span events

Adding span events is accomplished using `AddEvent` on the span object. In the
`PlaceOrder` function several span events are added. Some events have additional
attributes, others do not.

Adding a span event without attributes:

```go
span.AddEvent("prepared")
```

Adding a span event with additional attributes:

```go
span.AddEvent("charged",
    trace.WithAttributes(attribute.String("demo.payment.transaction.id", txID)))
```

### Create new spans

New spans are created with a tracer obtained from the global tracer provider:

```go
tracer = otel.Tracer("checkout")
```

```go
ctx, span := tracer.Start(ctx, "prepareOrderItemsAndShippingQuoteFromCart")
defer span.End()
```

### Kafka (Sarama) producer spans

This service writes the processed order onto a Kafka topic, which is then
processed by other services. The [Sarama](https://github.com/IBM/sarama) Kafka
client isn't instrumented by `otelc`, so the service creates the producer span
itself and injects the trace context into the message headers:

```go
func createProducerSpan(ctx context.Context, msg *sarama.ProducerMessage) trace.Span {
    spanContext, span := tracer.Start(
        ctx,
        fmt.Sprintf("%s publish", msg.Topic),
        trace.WithSpanKind(trace.SpanKindProducer),
        trace.WithAttributes(
            semconv.PeerService("kafka"),
            semconv.NetworkTransportTCP,
            semconv.MessagingSystemKafka,
            semconv.MessagingDestinationName(msg.Topic),
            semconv.MessagingOperationPublish,
            semconv.MessagingKafkaDestinationPartition(int(msg.Partition)),
        ),
    )

    carrier := propagation.MapCarrier{}
    propagator := otel.GetTextMapPropagator()
    propagator.Inject(spanContext, carrier)

    for key, value := range carrier {
        msg.Headers = append(msg.Headers, sarama.RecordHeader{Key: []byte(key), Value: []byte(value)})
    }

    return span
}
```

Once the producer acknowledges the message, or fails to, the span is enriched
with the outcome:

```go
span.SetAttributes(
    attribute.Bool("messaging.kafka.producer.success", true),
    attribute.Int("messaging.kafka.producer.duration_ms", int(time.Since(startTime).Milliseconds())),
    attribute.KeyValue(semconv.MessagingKafkaMessageOffset(int(successMsg.Offset))),
)
```

### Feature flag evaluations

The OpenFeature OpenTelemetry hook is registered, so feature flag evaluations
are recorded as events on the active span:

```go
openfeature.AddHooks(otelhooks.NewTracesHook())
```

## Metrics

The service doesn't create any metrics in its own code. The gRPC and HTTP
instrumentation injected by `otelc` produces metrics for incoming and outgoing
calls, and `otelc` also collects Go runtime metrics by default.

## Logs

You can send your logs to the OpenTelemetry Collector in two ways:

- Directly to the Collector
- Through a file or `stdout`

You can find documentation specifying how to use both these approaches in the
[Logs](/docs/languages/go/instrumentation/#logs) section of the
[Manual Instrumentation](/docs/languages/go/instrumentation/) documentation.

The Checkout service sends the logs directly to the Collector, and uses a log
bridge to send its logs, bridging to the `slog` logging package, which outputs
structured logs. The `otelc` instrumentation for `log/slog` only adds trace and
span IDs to log output and doesn't export logs over OTLP, so the service keeps
using the `otelslog` bridge, which exports through the global `LoggerProvider`
that `otelc` sets up.

### Logging functionality

First, initialize the logger and make it the default `slog` logger:

```go
logger = otelslog.NewLogger("checkout")
slog.SetDefault(logger)
```

The advantage of using `slog` is the ability to attach additional attributes to
the output. The following example attaches a few attributes such as the order
ID, shipping cost and total price. This makes it possible to view and parse
these as part of the log output and makes it easier to view them as separate
columns in Grafana:

```go
logger.LogAttrs(
    ctx,
    slog.LevelInfo, fmt.Sprintf("Order placed: %s, %d distinct items, total %.2f %s in %d ms", orderID.String(), len(prep.orderItems), totalPriceFloat, req.UserCurrency, time.Since(start).Milliseconds()),
    slog.String("demo.order.id", orderID.String()),
    slog.Float64("demo.shipping.amount", shippingCostFloat),
    slog.Float64("demo.order.amount", totalPriceFloat),
    slog.Int("demo.order.items.count", len(prep.orderItems)),
    slog.String("demo.shipping.tracking.id", shippingTrackingID),
    slog.String("user.id", req.UserId),
)
```

Failures are logged with the error and the IDs needed to investigate them:

```go
logger.ErrorContext(ctx, "failed to charge card: "+err.Error(),
    slog.Any("error", err),
    slog.String("user.id", req.UserId),
    slog.String("demo.order.id", orderID.String()),
    slog.Float64("demo.order.amount", totalPriceFloat),
    slog.String("server.address", cs.paymentSvcAddr),
    slog.Int("rpc.grpc.status_code", int(status.Code(err))),
)
```

Because the request context is passed to the logger, each log record is
correlated with the active span.

## Configuration

Besides the addresses of the services it calls, the Checkout service reads the
following optional environment variables to connect to flagd and Kafka:

| Variable                  | Default     | Description                                                                                                                        |
| ------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `FLAGD_PROTOCOL`          | `grpc`      | Protocol used to evaluate feature flags: `grpc` uses the flagd gRPC provider, `ofrep` uses flagd's OFREP endpoint.                 |
| `FLAGD_OFREP_PORT`        | `8016`      | Port of flagd's OFREP endpoint on `FLAGD_HOST`, used when `FLAGD_PROTOCOL` is `ofrep`.                                             |
| `KAFKA_ADDR`              |             | Kafka broker address. When unset, orders aren't published to Kafka.                                                                |
| `KAFKA_TOPIC`             | `orders`    | Topic that order messages are produced to.                                                                                         |
| `KAFKA_SECURITY_PROTOCOL` | `PLAINTEXT` | `PLAINTEXT`, `SSL`, `SASL_PLAINTEXT`, or `SASL_SSL`. `SSL` and `SASL_SSL` enable TLS, `SASL_PLAINTEXT` and `SASL_SSL` enable SASL. |
| `KAFKA_SASL_MECHANISM`    | `PLAIN`     | `PLAIN`, `SCRAM-SHA-256`, or `SCRAM-SHA-512`. Used when SASL is enabled.                                                           |
| `KAFKA_SASL_USERNAME`     |             | SASL username. Required when SASL is enabled.                                                                                      |
| `KAFKA_SASL_PASSWORD`     |             | SASL password. Required when SASL is enabled.                                                                                      |
