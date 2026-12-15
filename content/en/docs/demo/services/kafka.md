---
title: Kafka
cSpell:ignore: Dotel PLAINTEXT SASL SCRAM
---

This is used as a message queue service to connect the checkout service with the
accounting and fraud detection services.

[Kafka service source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/kafka/)

## Configuration

The checkout service produces order messages, and the accounting and fraud
detection services consume them. All three services read the following
environment variables to connect to Kafka:

| Variable                  | Default      | Description                                                                                                                              |
| ------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `KAFKA_ADDR`              | `kafka:9092` | Address of the Kafka broker. The default, set in `.env`, is the broker bundled with the demo.                                            |
| `KAFKA_TOPIC`             | `orders`     | Topic that checkout produces order messages to, and that accounting and fraud detection consume from.                                    |
| `KAFKA_SECURITY_PROTOCOL` | `PLAINTEXT`  | `PLAINTEXT`, `SSL`, `SASL_PLAINTEXT`, or `SASL_SSL`.                                                                                     |
| `KAFKA_SASL_MECHANISM`    |              | `PLAIN`, `SCRAM-SHA-256`, or `SCRAM-SHA-512`. Used only with `SASL_PLAINTEXT` or `SASL_SSL`, which fall back to `PLAIN` when it's unset. |
| `KAFKA_SASL_USERNAME`     |              | Required with `SASL_PLAINTEXT` or `SASL_SSL`.                                                                                            |
| `KAFKA_SASL_PASSWORD`     |              | Required with `SASL_PLAINTEXT` or `SASL_SSL`.                                                                                            |

Set these variables in `.env` (or `.env.override`) rather than on an individual
service, so that the producer and consumers connect to the same broker and
topic.

The broker bundled with the demo only accepts plaintext connections on
`kafka:9092`. To use TLS or SASL, set `KAFKA_ADDR` to a broker listener that
uses the selected `KAFKA_SECURITY_PROTOCOL`. If the address and the security
protocol don't match the listener, the services can't connect to Kafka.

Leave the `KAFKA_SASL_*` variables unset for `PLAINTEXT` and `SSL` connections.
The accounting service fails at startup if any of them is set without a SASL
security protocol.

For how each service applies these settings, see the
[Accounting](../accounting/#kafka-connection), [Checkout](../checkout/), and
[Fraud Detection](../fraud-detection/) service pages.

## Auto-instrumentation

This service relies on the OpenTelemetry Java agent and the built in
[JMX Metric Insight Module](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/jmx-metrics/javaagent)
to capture
[Kafka broker metrics](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/library/kafka-broker.md)
and send them off to the collector via OTLP.

The agent is passed into the process using the `-javaagent` command line
argument. Command line arguments are added through the `KAFKA_OPTS` in the
`Dockerfile`.

```dockerfile
ENV KAFKA_OPTS="-javaagent:/tmp/opentelemetry-javaagent.jar -Dotel.jmx.target.system=kafka-broker"
```
