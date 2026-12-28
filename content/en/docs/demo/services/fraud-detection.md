---
title: Fraud Detection Service
linkTitle: Fraud Detection
aliases: [frauddetectionservice]
cSpell:ignore: JAAS PLAINTEXT SASL SCRAM
---

This service analyses incoming orders and detects malicious customers. This is
only mocked: the service consumes orders from Kafka, records business metrics
for them, and logs each consumed record.

[Fraud Detection service source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/fraud-detection/)

## Auto-instrumentation

This service relies on the OpenTelemetry Java agent to automatically instrument
libraries such as Kafka and Log4j, and to configure the OpenTelemetry SDK. The
agent is passed into the process using the `-javaagent` command line argument,
which is added through the `JAVA_TOOL_OPTIONS` environment variable in the
`Dockerfile`. The JVM picks it up when it starts the service's shadow JAR.

```dockerfile
ENV JAVA_TOOL_OPTIONS="-javaagent:/usr/src/app/opentelemetry-javaagent.jar -Xmx180m"
```

## Kafka connection

The service consumes orders from the Kafka broker set in `KAFKA_ADDR`, which is
required, using the topic set in `KAFKA_TOPIC` (default `orders`). The following
optional environment variables configure TLS and SASL authentication for Kafka
clusters that require it:

- `KAFKA_SECURITY_PROTOCOL`: `PLAINTEXT` (default when unset), `SSL`,
  `SASL_PLAINTEXT`, or `SASL_SSL`.
- `KAFKA_SASL_MECHANISM`: `PLAIN` (default), `SCRAM-SHA-256`, or
  `SCRAM-SHA-512`. Only used with `SASL_PLAINTEXT` or `SASL_SSL`.
- `KAFKA_SASL_USERNAME` and `KAFKA_SASL_PASSWORD`: credentials, required when a
  SASL security protocol is selected. The service escapes them before building
  the JAAS configuration for the Kafka client.

Unsupported values, or a SASL security protocol without credentials, make the
service fail at startup.

The service doesn't configure a custom trust store, so with `SSL` and `SASL_SSL`
the Kafka client validates the broker certificate against the JVM's default
trust store. To connect to a broker whose certificate was issued by a private
certificate authority (CA), the JVM must trust that CA.

## Traces

The Java agent instruments the Kafka consumer. The demo enables receive
telemetry and experimental Kafka span attributes for this service:

```yaml
- OTEL_INSTRUMENTATION_KAFKA_EXPERIMENTAL_SPAN_ATTRIBUTES=true
- OTEL_INSTRUMENTATION_MESSAGING_EXPERIMENTAL_RECEIVE_TELEMETRY_ENABLED=true
```

With receive telemetry enabled, the agent creates an `orders receive` span for
each poll that returns records, and an `orders process` span for each order as a
child of that `orders receive` span. Each `orders process` span carries a span
link, rather than a parent-child relationship, to the checkout service's
`orders publish` span that produced the order. To follow an order from checkout
to fraud detection in Jaeger, look for the `orders process` span.

## Metrics

### Custom metrics

The service records business metrics for every order it consumes, using the
OpenTelemetry API. The Java agent provides the SDK and exports the metrics. The
instruments are created from a `Meter` named `fraud-detection`:

```java
var meter = telemetry.getMeter("fraud-detection");
orders = meter.counterBuilder("demo.business.orders")
    .setDescription("Number of processed orders")
    .setUnit("{order}")
    .build();
sales = meter.counterBuilder("demo.business.sales")
    .ofDoubles()
    .setDescription("Value of ordered products, excluding shipping")
    .setUnit("{currency}")
    .build();
```

The following custom metrics are available:

- `demo.business.orders` (`long` counter, unit `{order}`): number of processed
  orders, incremented once per order.
- `demo.business.sales` (`double` counter, unit `{currency}`): value of ordered
  products, computed as product price multiplied by quantity and excluding
  shipping. A `currency` attribute, for example `USD`, keeps the amounts of
  different currencies separate.

Orders without an ID, or with an invalid price or quantity, aren't counted, and
the service logs a warning instead. Counters reset when the service restarts,
and replayed Kafka messages can count an order again. Because the metrics are
recorded by the order consumer, the `kafkaConsumerDead` feature flag pauses them
and the `kafkaQueueProblems` feature flag delays them.

### Auto-instrumented metrics

The Java agent provides
[runtime metrics for the JVM](/docs/specs/semconv/runtime/jvm-metrics/). The
service also opts in to SDK self-observability metrics, shown in the
[Self-Observability dashboard](/docs/demo/self-observability-dashboard/).

## Logs

The service logs using Log4j, which is automatically configured by the Java
agent. The agent adds the trace and span IDs to log records written while a span
is active, enabling log correlation with traces. The per-record logs are written
inside the `orders process` span, so they include the trace context. Logs
written outside a span, such as the consumer leaving and rejoining the consumer
group or a failed poll, don't include trace and span IDs.

The consumer loop puts the Kafka topic and consumer group into the Log4j thread
context:

```kotlin
CloseableThreadContext.put("messaging.destination.name", topic)
    .put("messaging.consumer.group.name", groupID).use {
```

The `Dockerfile` configures the Java agent to export these values as the
`messaging.destination.name` and `messaging.consumer.group.name` log record
attributes:

```dockerfile
ENV OTEL_INSTRUMENTATION_LOG4J_APPENDER_EXPERIMENTAL_MDC_ATTRIBUTES_INCLUDED="messaging.destination.name,messaging.consumer.group.name"
```

The service logs the following events:

- Each consumed record, with its order ID, topic, partition, offset, and the
  running count of consumed records.
- The per-record processing delay, as a warning, while the `kafkaQueueProblems`
  feature flag is on.
- The consumer leaving and rejoining the consumer group, when the
  `kafkaConsumerDead` feature flag is turned on and off.
- Kafka poll failures, as errors.

## Feature flags

The service evaluates the following feature flags through the OpenFeature flagd
provider:

- `kafkaQueueProblems`: sleeps the given number of milliseconds before
  processing each consumed record, so consumer lag climbs.
- `kafkaConsumerDead`: unsubscribes the consumer from the topic and stops
  polling until the flag is turned off.

See [Feature Flags](/docs/demo/feature-flags/) for details.
