---
title: Supported libraries
description: Libraries and frameworks instrumented out of the box.
weight: 10
# prettier-ignore
cSpell:ignore: amqp anthropics clickhouse genai gocql gofiber gonic labstack linode linodego logrus olivere openai opensearch rabbitmq runtimemetrics segmentio sirupsen uber
---

Compile-time instrumentation packages are hosted in the
[`opentelemetry-go-compile-contrib`](https://github.com/open-telemetry/opentelemetry-go-compile-contrib)
repository. When your application or its dependencies use one of the supported
libraries below, `otelc` discovers and applies the matching instrumentation
automatically at build time, or you can pin them explicitly in
`otel.instrumentation.go` using `otelc pin`.

> [!NOTE]
>
> Packages in `opentelemetry-go-compile-contrib` require `otelc >= v1.2.0` in
> general. GLS-dependent instrumentations (`go.opentelemetry.io/otel/sdk/trace`,
> `go.opentelemetry.io/otel/trace`, and log correlation packages) require
> `otelc >= v1.3.0`.

| Category                  | Library or framework      | Import path                                      | Instrumented operations                                         |
| ------------------------- | ------------------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| **HTTP / Web**            | HTTP (standard library)   | `net/http`                                       | Client and server spans, HTTP metrics                           |
|                           | Gin                       | `github.com/gin-gonic/gin`                       | Server span route enrichment and errors                         |
|                           | Fiber                     | `github.com/gofiber/fiber/v2`                    | Server spans, status code, route                                |
|                           | Echo                      | `github.com/labstack/echo/v4`                    | Server span route enrichment and errors                         |
| **RPC & Cloud**           | gRPC                      | `google.golang.org/grpc`                         | Client and server RPC spans and metrics                         |
|                           | AWS SDK for Go v2         | `github.com/aws/aws-sdk-go-v2`                   | AWS SDK client operation spans                                  |
|                           | Kubernetes client         | `k8s.io/client-go`                               | Informer event handler spans                                    |
|                           | Linode                    | `github.com/linode/linodego/v2`                  | HTTP client spans, duration metric                              |
|                           | Stripe                    | `github.com/stripe/stripe-go` (`v81`, `v82`)     | Client request spans, duration metric                           |
| **Databases & Caches**    | SQL databases             | `database/sql`                                   | Database client spans (queries, execs, transactions)            |
|                           | Redis                     | `github.com/redis/go-redis/v9`                   | Redis client command and pipeline spans                         |
|                           | MongoDB                   | `go.mongodb.org/mongo-driver` (`v1`, `v2`)       | MongoDB command spans, duration histogram (`v2`)                |
|                           | Elastic                   | `github.com/olivere/elastic/v7`                  | Elasticsearch client request spans                              |
|                           | OpenSearch                | `github.com/opensearch-project/opensearch-go/v5` | OpenSearch client request spans                                 |
|                           | Cassandra (gocql)         | `github.com/apache/cassandra-gocql-driver/v2`    | Cassandra CQL query spans                                       |
|                           | ClickHouse                | `github.com/ClickHouse/clickhouse-go/v2`         | ClickHouse client spans (native API)                            |
| **Messaging**             | Kafka                     | `github.com/segmentio/kafka-go`                  | Kafka producer and consumer message spans                       |
|                           | RabbitMQ                  | `github.com/rabbitmq/amqp091-go`                 | RabbitMQ publish and consume spans                              |
| **GenAI**                 | OpenAI                    | `github.com/openai/openai-go` (`v1` – `v3`)      | Client spans, tokens, streaming                                 |
|                           | Anthropic                 | `github.com/anthropics/anthropic-sdk-go`         | Client message spans, tokens                                    |
|                           | Google GenAI              | `google.golang.org/genai`                        | Gemini client spans, tokens, streaming                          |
| **Logging (Correlation)** | `log` (standard library)  | `log`                                            | Context injection into stdlib `log` (`otelc >= v1.3.0`)         |
|                           | `slog` (standard library) | `log/slog`                                       | `trace_id` / `span_id` in `slog` handler (`otelc >= v1.3.0`)    |
|                           | Logrus                    | `github.com/sirupsen/logrus`                     | `trace_id` / `span_id` fields in Logrus (`otelc >= v1.3.0`)     |
|                           | Zap                       | `go.uber.org/zap`                                | `trace_id` / `span_id` fields in Zap (`otelc >= v1.3.0`)        |
| **SDK & Runtime**         | OTel Init                 | `go.opentelemetry.io/otel/init`                  | Automatic SDK initialization and runtime metrics                |
|                           | OTel API                  | `go.opentelemetry.io/otel`                       | Global tracer provider protection                               |
|                           | OTel SDK Trace            | `go.opentelemetry.io/otel/sdk/trace`             | Goroutine-local storage (GLS) span tracking (`otelc >= v1.3.0`) |
|                           | OTel Trace                | `go.opentelemetry.io/otel/trace`                 | GLS fallback for `SpanFromContext` (`otelc >= v1.3.0`)          |

HTTP and gRPC instrumentation produce spans and metrics, including automatic
[context propagation](/docs/concepts/context-propagation/) between services.
Instrumentation follows the OpenTelemetry
[semantic conventions](/docs/specs/semconv/) for each library. Go runtime
metrics are collected by default and can be turned off by adding
`runtimemetrics` to `OTEL_GO_DISABLED_INSTRUMENTATIONS`.

The set of supported library versions is declared by each instrumentation's
rules. For the authoritative, up-to-date list, see the
[instrumentation packages](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/tree/main/instrumentation)
in the `opentelemetry-go-compile-contrib` repository.

## Requesting a library

If a library you rely on isn't instrumented yet, open a
[feature request](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/issues)
in `opentelemetry-go-compile-contrib`. You can also add instrumentation
yourself: the repository's
[instrumentation guide](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/blob/main/docs/instrument-guide.md)
walks through defining rules and implementing hooks for a new library.
