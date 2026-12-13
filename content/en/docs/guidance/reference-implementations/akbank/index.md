---
title: 'Akbank: OpenTelemetry across an on-premises banking platform'
linkTitle: Akbank
# prettier-ignore
cSpell:ignore: Akbank atilsensalduz Atıl Cenk cilcenk Cirit ContribFest Emrullah emrullahcirit exemplars inhouse loadbalancing OperatorHub otelbin sattributes Sensalduz spanmetrics Türkiye WildFly Çil
---

By [Cenk Çil](https://github.com/cilcenk) (Akbank),
[Emrullah Cirit](https://github.com/emrullahcirit) (Akbank),
[Atıl Sensalduz](https://github.com/atilsensalduz) (Akbank) | December 2, 2026

Akbank is one of Türkiye's largest private banks. Its digital channels (mobile
and internet banking, branch systems, lending and payments) run on more than
1,000 distinct services across several on-premises Red Hat OpenShift and
Kubernetes clusters in multiple regions. The estate mixes Java
backend-for-frontend (BFF) services on JBoss EAP / WildFly and Spring, services
in other languages such as .NET Core and Python, and applications bought from
third-party vendors whose code the bank cannot change or rebuild.

Today **more than 20,000 production pods** running these services are
instrumented with OpenTelemetry. Akbank is also listed among the
[OpenTelemetry adopters](/ecosystem/adopters/).

Banking regulation shapes every observability decision: telemetry contains
customer and transaction context, so the platform runs on-premises in a
**disconnected environment**. The clusters have no internet access, and every
component, from collection to storage and analysis, runs inside the bank's own
network.

## Organizational structure

Akbank has around 2,000 developers. Observability is owned centrally by the SRE
team: it runs the OpenTelemetry Operator, the Collector tiers and an in-house
backend, and owns the instrumentation defaults. Application teams get traces,
metrics and correlated logs without changing their code; vendor, .NET and
other-language workloads are onboarded with a pod annotation.

## Environment and scale

| Dimension                | Details                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Infrastructure           | On-premises and disconnected (no internet access): Red Hat OpenShift and Kubernetes, tens of clusters across multiple regions    |
| Languages instrumented   | Java BFF services (JBoss EAP / WildFly, Spring), other languages (.NET Core, Python and others), third-party vendor applications |
| Number of services       | More than 1,000 distinct services: Java BFF services, other languages (.NET Core, Python and others) and vendor products         |
| Instrumented pods        | More than 20,000 production pods instrumented with OpenTelemetry                                                                 |
| Scale                    | Billions of spans per day, even after tail sampling                                                                              |
| Collector fleet          | A DaemonSet agent on every node of every cluster; ~20 load-balancing and ~30 gateway pods in a central cluster                   |
| Observability backend(s) | A trace backend, a metrics backend, a log backend and an internally developed backend for traces, metrics and logs               |

## Why OpenTelemetry

Before OpenTelemetry, telemetry at the bank was split across tools that did not
share identifiers: application logs in one system, metrics in a separate stack,
and tracing from a commercial APM product licensed for a limited number of
hosts. Only some pods ran its agent, so every request that crossed an
unmonitored host lost its trace, and no transaction could be followed end to
end. Incident calls often started with "which system has the data?" rather than
"what is broken?", and each tool came with its own agents and license terms, so
changing a backend meant re-instrumenting applications.

The SRE team wanted three things:

- One wire format for traces, metrics and logs, so that instrumentation in
  thousands of applications would not be tied to any one backend.
- Trace context everywhere, including in places a bank cannot change quickly:
  legacy application servers, vendor applications and Oracle application error
  tables.
- Components that can all run on-premises, without internet access.

OpenTelemetry gave the first two through zero-code instrumentation and OTLP, and
the third because every component runs inside the bank's own clusters. Because
instrumentation no longer depends on a per-host license, every service is
instrumented: more than 20,000 production pods across more than 1,000 distinct
services send telemetry over OTLP, and traces are complete from the API gateway
down to the databases, the mainframe and message queues.

## OpenTelemetry components in use

### SDKs and instrumentation

Instrumentation is a combination of zero-code auto-instrumentation and manual
instrumentation:

- **Java (BFF services):** the
  [OpenTelemetry Java agent](/docs/zero-code/java/agent/) on JBoss EAP / WildFly
  and Spring applications, with no code changes in the first phase. The agent
  JAR is added to the application images and enabled with a `-javaagent` JVM
  flag, which is how the bank's Java applications started sending traces and
  metrics. HTTP servers and clients, JDBC, JMS and Kafka are covered by the
  agent's instrumentations.
- **.NET, other languages and vendor applications:** zero-code
  [auto-instrumentation injected](/docs/platforms/kubernetes/operator/automatic/)
  by the OpenTelemetry Operator through an `Instrumentation` resource and an
  annotation at namespace or deployment level; the Operator adds the
  instrumentation libraries through an init container. This is what let the team
  cover applications it cannot rebuild without asking every vendor for a code
  change.
- **Entry points:** the API gateway, where client requests first enter the
  bank's systems, is instrumented as well. A trace therefore starts at the
  gateway and runs through the BFF services and the microservices behind them
  down to the calls to databases, the mainframe and message queues.
- **Manual instrumentation:** where the business flow is invisible to
  auto-instrumentation, such as batch jobs, message consumers and internal steps
  of a long transaction, teams add spans and attributes with the OpenTelemetry
  API on top of the agent.
- **Resource attributes:** `service.name`, `service.namespace`,
  `service.version`, `deployment.environment.name` and the `k8s.*` attributes
  are set consistently, so every signal can be attributed to a team, a cluster
  and a release.
- **Log correlation:** the Java agent injects `trace_id` and `span_id` into the
  logging context, so every log line can be joined with its trace, even when the
  trace itself was not sampled.

### OpenTelemetry Collector

The Collectors run in three tiers: an [agent](/docs/collector/deploy/agent/) in
every cluster, and the load-balancing and
[gateway](/docs/collector/deploy/gateway/) tiers in a central cluster:

1. **Agent:** a DaemonSet on every node of every cluster. Applications send OTLP
   to a node-local endpoint. The agent does the work that is cheapest close to
   the source:
   - drops noise spans (health, readiness and liveness checks, actuator, metrics
     scrapes, Swagger, favicon) before they cross the network;
   - adds Kubernetes metadata with
     [`k8sattributes`](/docs/platforms/kubernetes/collector/components/#kubernetes-attributes-processor)
     (pod, node, namespace, deployment, container image and tag) and copies two
     **team ownership pod labels** (the development team and the SRE team) onto
     every span, which is how every trace is attributed to a team;
   - deletes `process.command_line` / `process.command_args`, which can carry
     secrets;
   - extracts business codes (function code, channel code) from the Kafka
     message key into span attributes.
2. **Load-balancing tier:** a Deployment in the central cluster running the
   [`loadbalancing` exporter][lb-exporter] with `routing_key: traceID` and the
   `k8s` resolver on the gateway's headless Service, so every span of a trace,
   whichever cluster, node and service produced it, reaches the same gateway
   pod.
3. **Gateway:** a Deployment in the central cluster that sees each trace
   complete. It derives span metrics, applies tail sampling per backend, drops
   high-cardinality attributes and exports.

Only traces need trace-aware routing, so metrics go from the agents straight to
the gateway tier. Logs do not pass through the Collectors: they keep flowing
directly to the log backend through the existing log pipeline, and the
`trace_id` the Java agent puts into every log line is what joins them with
traces.

Applications only ever know their node-local endpoint, so sampling, processing
and export settings change in one place without touching thousands of
deployments.

### OpenTelemetry Operator

The [Operator](/docs/platforms/kubernetes/operator/) is installed with its Helm
chart (OperatorHub is also an option on OpenShift). It manages
auto-instrumentation injection for .NET, other-language and vendor workloads.
The Collectors themselves are deployed with the
[OpenTelemetry Collector Helm chart](/docs/platforms/kubernetes/helm/collector/).

### Other components

The bank also runs an internally developed backend for traces, metrics and logs.
It is one of the observability backends behind the gateway tier: it receives
traces over OTLP and reads metrics from the metrics backend. A trace opened
there has Trace, Logs and Metrics tabs, so the logs and the pod metrics that
belong to the same request sit next to its spans. The screenshot below shows
this view in a demo environment with synthetic data:

![Trace view of the in-house backend: a money transfer request across nine services shown as a waterfall, with Trace, Logs and Metrics tabs](trace-view.png)

## Architecture

```mermaid
---
config:
  flowchart:
    curve: basis
---
flowchart LR
  subgraph Workloads["Workloads"]
    direction TB
    GW["fa:fa-door-open<br/>API gateway<br/>client entry point"]:::node
    J["fab:fa-java<br/>Java BFF services<br/>OTel Java agent"]:::node
    N["fa:fa-cubes<br/>.NET, other languages<br/>and vendor apps<br/>Operator-injected"]:::node
  end
  subgraph edge["Every cluster, per node"]
    A["fa:fa-shuffle<br/>Agent Collector<br/>DaemonSet"]:::node
  end
  subgraph central["Central cluster"]
    direction TB
    LB["fa:fa-scale-balanced<br/>Load-balancing Collectors<br/>route by trace ID"]:::node
    G["fa:fa-filter<br/>Gateway Collectors<br/>span metrics +<br/>per-backend tail sampling"]:::node
  end
  T[("fa:fa-diagram-project<br/>Trace backend")]:::store
  C[("fa:fa-magnifying-glass<br/>In-house backend")]:::store
  M[("fa:fa-chart-line<br/>Metrics backend")]:::store
  E[("fa:fa-file-lines<br/>Log backend<br/>logs, keyed by trace_id")]:::store

  J L_J_A@== OTLP ==> A
  N L_N_A@== OTLP ==> A
  A L_A_LB@== traces ==> LB
  LB L_LB_G@== traces ==> G
  A L_A_G@== metrics ==> G
  G L_G_T@== traces ==> T
  G L_G_C@== traces ==> C
  G L_G_M@== metrics ==> M
  M L_M_C@-. "metrics via PromQL" .-> C
  J L_J_E@-. "logs with trace_id" .-> E
  N L_N_E@-.-> E
  T L_T_C@-. "trace fallback" .-> C
  E L_E_C@-. "logs by trace_id" .-> C
  GW L_GW_A@== OTLP ==> A
  GW -- requests --> J

  classDef node fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
  classDef store fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
  style Workloads fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  style edge fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  style central fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  linkStyle 0,1,13 stroke:#94a3b8, fill:none, stroke-width:3px
  linkStyle 2,3,5,6 stroke:#a3e635, fill:none, stroke-width:3px
  linkStyle 4,7 stroke:#7dd3fc, fill:none, stroke-width:3px
  linkStyle 9,10 stroke:#fbbf24, fill:none, stroke-width:3px
  linkStyle 8,11,12 stroke:#c4b5fd, fill:none, stroke-width:3px
  linkStyle 14 stroke:#64748b, fill:none, stroke-width:1.5px

  L_J_A@{ animation: fast }
  L_N_A@{ animation: fast }
  L_A_LB@{ animation: fast }
  L_LB_G@{ animation: fast }
  L_A_G@{ animation: fast }
  L_G_T@{ animation: fast }
  L_G_C@{ animation: fast }
  L_G_M@{ animation: fast }
  L_M_C@{ animation: slow }
  L_J_E@{ animation: slow }
  L_N_E@{ animation: slow }
  L_T_C@{ animation: slow }
  L_E_C@{ animation: slow }
  L_GW_A@{ animation: fast }
```

The thin gray arrow shows the request path from the API gateway to the BFF
services. The colored, animated arrows show telemetry: OTLP from the workloads
in gray, traces in green, metrics in blue, logs in yellow and the in-house
backend's reads in purple.

Each trace backend receives its own sampled stream (see below).

### Deployment and lifecycle management

The SRE team deploys the OpenTelemetry Operator and all three Collector tiers
with Helm charts through GitOps with Argo CD: the Operator and the agent tier to
every cluster, the load-balancing and gateway tiers to the central cluster. A
sampling, processing or export change is a pull request to the GitOps
repository; Argo CD applies it cluster by cluster, and no application deployment
is touched. Collector and agent versions are upgraded monthly, through the same
GitOps flow: the new image tag is a pull request, and Argo CD rolls it out
cluster by cluster.

### Sampling and data governance

Sampling is [tail-based](/docs/concepts/sampling/#tail-sampling) and happens
only at the gateway tier. Because the load-balancing tier routes by trace ID,
each keep-or-drop decision is made once per complete trace, never per fragment.

Different backends need different shares of the data, so the gateway does not
sample once. Incoming traces enter a single pipeline that ends in a `forward`
connector; from there they fan out to one pipeline per backend, each with its
own [`tail_sampling` processor][tailsample-processor]:

- **In-house backend:** traces with an error are always kept, plus a 5%
  probabilistic share; one known noisy service is dropped.
- **Trace backend:** most services at 100%; the highest-volume mobile-path
  services at 10% plus all errors; a batch service family only when it writes
  (`db.operation = UPDATE`); non-error traces from a group of noisy external
  hosts are dropped.

**Span metrics before sampling.** The same `forward` connector also feeds
[`spanmetrics` connectors][spanmetrics-connector], which compute request-rate,
error and duration histograms (`http.request.method`,
`http.response.status_code`, `http.route`, `server.address`) from **every**
span, before any sampling decision. Dashboards and alerts therefore stay
accurate even though only a fraction of traces is stored. The connector also
attaches exemplars, so each duration histogram carries the trace IDs of sample
requests; because the metrics are computed before sampling, an exemplar can
point to a trace that was not kept. Separate `spanmetrics` instances with their
own dimensions serve teams that need extra ones (for example `db.name` for one
domain), using filter processors to keep each one's input small.

**Cardinality and volume.** The gateway removes `service.instance.id`,
`messaging.kafka.message.offset` and `thread.id` before export, and a `routing`
connector sends metrics to the right metrics backend by `service.name`. Every
tier runs `memory_limiter` before `batch`.

Two things fill the gap left by unsampled traces:

- **Logs keyed by trace ID.** Log lines carry `trace_id` whether or not the
  trace was kept, so logs are looked up by trace ID first and span presence is
  treated as optional.
- **Oracle application error tables.** Many applications write business and
  technical errors into Oracle tables. Once the trace ID was added to those
  rows, an error code could be followed to the exact request, its spans and its
  logs.

## Configuration

### SDK configuration

Each application namespace has an `Instrumentation` resource for the
Operator-injected .NET, other-language and vendor workloads. The excerpt below
is trimmed from a production manifest: the images are mirrored to an internal
registry, and the Go, Node.js, Python, Apache HTTPD and NGINX sections are left
out. Java BFF services use the OpenTelemetry Java agent with the same exporter
endpoint, protocol and propagators.

The SDKs keep every trace (`parentbased_always_on`), because the sampling
decision is made later, at the gateway, once the whole trace is visible. The SDK
log exporter is turned off (`OTEL_LOGS_EXPORTER=none`), because logs keep
flowing through the existing log pipeline and are joined with traces by
`trace_id`.

```yaml
apiVersion: opentelemetry.io/v1alpha1
kind: Instrumentation
metadata:
  name: <namespace>-instrumentation
  namespace: <namespace>
spec:
  exporter:
    endpoint: http://$(OTEL_NODE_IP):4317 # node-local agent Collector
  propagators: [tracecontext, baggage]
  sampler:
    type: parentbased_always_on # sampling happens at the gateway
  java:
    image: registry.example.internal/open-telemetry/opentelemetry-operator/autoinstrumentation-java:2.20.0
    env:
      - { name: OTEL_EXPORTER_OTLP_PROTOCOL, value: grpc }
      - { name: OTEL_LOGS_EXPORTER, value: none } # logs use the existing pipeline
    resources:
      limits: { cpu: 500m, memory: 256Mi }
      requests: { cpu: 50m, memory: 64Mi }
  dotnet:
    image: registry.example.internal/open-telemetry/opentelemetry-operator/autoinstrumentation-dotnet:1.8.0
    env:
      - { name: OTEL_EXPORTER_OTLP_PROTOCOL, value: grpc }
      - { name: OTEL_LOGS_EXPORTER, value: none }
    resourceRequirements:
      limits: { cpu: 500m, memory: 256Mi }
      requests: { cpu: 50m, memory: 128Mi }
```

### Collector configuration

The excerpts below are trimmed from the production Helm values. Endpoints and
service names are replaced with placeholders; `health_check`, self-telemetry and
duplicate pipelines are left out. The OTelBin links show the same configuration
without the Helm `mode` key, so they validate as plain Collector configurations.

#### Agent (DaemonSet)

You can also view this pipeline on [OTelBin][agent-otelbin].

<details>
<summary>Agent Collector configuration (trimmed)</summary>

```yaml
mode: daemonset
config:
  receivers:
    otlp:
      protocols:
        grpc: { endpoint: 0.0.0.0:4317 }
        http: { endpoint: 0.0.0.0:4318 }
  processors:
    memory_limiter:
      { check_interval: 5s, limit_percentage: 80, spike_limit_percentage: 25 }
    filter/noise: # drop health / scrape noise at the node
      error_mode: ignore
      traces:
        span:
          - IsMatch(attributes["http.route"], ".*(health|actuator|metrics).*")
          - IsMatch(attributes["url.path"],
            ".*(actuator|metrics|prometheus|swagger|favicon).*")
    resource/delete: # command lines can carry secrets
      attributes:
        - { key: process.command_line, action: delete }
        - { key: process.command_args, action: delete }
    attributes/kafka_key: # business codes from the Kafka message key
      actions:
        - key: messaging.kafka.message.key
          pattern: ^(?P<function_code>[^|]+)
          action: extract
    k8sattributes:
      extract:
        metadata:
          [
            k8s.pod.name,
            k8s.node.name,
            k8s.namespace.name,
            k8s.deployment.name,
            container.image.name,
            container.image.tag,
          ]
        labels: # team ownership on every span
          - { tag_name: dev-team, key: dev-team, from: pod }
          - { tag_name: sre-team, key: sre-team, from: pod }
    batch: { send_batch_size: 4096, send_batch_max_size: 32768, timeout: 5s }
  exporters:
    otlphttp/lb: # traces -> load-balancing tier
      endpoint: ${env:LB_COLLECTOR_ENDPOINT}
      sending_queue: { enabled: true, num_consumers: 10, queue_size: 500000 }
    otlphttp/gateway: # metrics -> gateway directly
      endpoint: ${env:GATEWAY_COLLECTOR_ENDPOINT}
      sending_queue: { enabled: true, num_consumers: 10, queue_size: 500000 }
  service:
    pipelines:
      traces:
        receivers: [otlp]
        processors:
          [
            memory_limiter,
            filter/noise,
            resource/delete,
            attributes/kafka_key,
            k8sattributes,
            batch,
          ]
        exporters: [otlphttp/lb]
      metrics:
        receivers: [otlp]
        processors: [memory_limiter, resource/delete, batch]
        exporters: [otlphttp/gateway]
```

</details>

#### Load-balancing tier (Deployment)

You can also view this pipeline on [OTelBin][lb-otelbin].

<details>
<summary>Load-balancing Collector configuration (trimmed)</summary>

```yaml
mode: deployment
config:
  receivers:
    otlp:
      protocols:
        grpc: { endpoint: 0.0.0.0:4317 }
        http: { endpoint: 0.0.0.0:4318 }
  exporters:
    loadbalancing/traces:
      routing_key: traceID # all spans of a trace -> same gateway pod
      protocol:
        otlp:
          tls: { insecure: true }
          timeout: 15s
          sending_queue: { enabled: true, num_consumers: 20, queue_size: 3000 }
          retry_on_failure:
            {
              enabled: true,
              initial_interval: 5s,
              max_interval: 30s,
              max_elapsed_time: 60s,
            }
      resolver:
        k8s:
          service: otel-gateway-collector-headless
          ports: [4317]
  processors:
    memory_limiter:
      { check_interval: 1s, limit_percentage: 85, spike_limit_percentage: 25 }
    batch: { send_batch_size: 2048, send_batch_max_size: 4096, timeout: 5s }
  service:
    pipelines:
      traces:
        receivers: [otlp]
        processors: [memory_limiter, batch]
        exporters: [loadbalancing/traces]
```

</details>

#### Gateway (Deployment)

You can also view this pipeline on [OTelBin][gateway-otelbin].

<details>
<summary>Gateway Collector configuration (trimmed)</summary>

```yaml
mode: deployment
config:
  receivers:
    otlp:
      protocols:
        grpc: { endpoint: 0.0.0.0:4317 }
        http: { endpoint: 0.0.0.0:4318 }
  connectors:
    forward/traces: {} # one input, fan-out to per-backend pipelines
    spanmetrics: # RED metrics from every span, before sampling
      histogram:
        explicit:
          { buckets: [5ms, 10ms, 50ms, 100ms, 250ms, 500ms, 1s, 2s, 5s, 10s] }
        unit: s
      dimensions:
        - { name: http.request.method, default: GET }
        - name: http.response.status_code
        - name: http.route
        - name: server.address
      exemplars: { enabled: true }
      metrics_flush_interval: 60s
      metrics_expiration: 15m
  processors:
    memory_limiter:
      { check_interval: 5s, limit_percentage: 80, spike_limit_percentage: 25 }
    resource/drop:
      { attributes: [{ key: service.instance.id, action: delete }] }
    attributes/drop:
      actions:
        - { key: messaging.kafka.message.offset, action: delete }
        - { key: thread.id, action: delete }
    tail_sampling/inhouse:
      decision_wait: 15s
      num_traces: 200000
      policies:
        - {
            name: errors,
            type: status_code,
            status_code: { status_codes: [ERROR] },
          }
        - {
            name: baseline,
            type: probabilistic,
            probabilistic: { sampling_percentage: 5 },
          }
    tail_sampling/trace-backend:
      decision_wait: 15s
      num_traces: 200000
      policies:
        - name: hot-path-10pct # highest-volume mobile-path services
          type: and
          and:
            and_sub_policy:
              - {
                  name: hot-path,
                  type: string_attribute,
                  string_attribute:
                    {
                      key: service.name,
                      values: ['mobile-.*'],
                      enabled_regex_matching: true,
                    },
                }
              - {
                  name: ten-pct,
                  type: probabilistic,
                  probabilistic: { sampling_percentage: 10 },
                }
        - name: hot-path-errors
          type: and
          and:
            and_sub_policy:
              - {
                  name: hot-path,
                  type: string_attribute,
                  string_attribute:
                    {
                      key: service.name,
                      values: ['mobile-.*'],
                      enabled_regex_matching: true,
                    },
                }
              - {
                  name: errors,
                  type: status_code,
                  status_code: { status_codes: [ERROR] },
                }
        - name: everything-else # all other services, kept in full
          type: string_attribute
          string_attribute:
            {
              key: service.name,
              values: ['mobile-.*'],
              enabled_regex_matching: true,
              invert_match: true,
            }
    batch: { send_batch_size: 8192, send_batch_max_size: 16384, timeout: 10s }
  exporters:
    otlp/inhouse:
      endpoint: dns:///inhouse-ingest-headless.example.internal:4317
      balancer_name: round_robin # client-side gRPC balancing across ingest pods
      tls: { insecure: true }
    otlp/trace-backend:
      endpoint: trace-backend.example.internal:4317
      sending_queue: { enabled: true, num_consumers: 10, queue_size: 500000 }
      tls: { insecure: true }
    otlphttp/metrics-backend:
      metrics_endpoint: https://metrics-backend.example.internal/v1/metrics
  service:
    pipelines:
      traces/in:
        receivers: [otlp]
        processors: [memory_limiter]
        exporters: [forward/traces]
      traces/inhouse:
        receivers: [forward/traces]
        processors:
          [tail_sampling/inhouse, resource/drop, attributes/drop, batch]
        exporters: [otlp/inhouse]
      traces/trace-backend:
        receivers: [forward/traces]
        processors:
          [tail_sampling/trace-backend, resource/drop, attributes/drop, batch]
        exporters: [otlp/trace-backend]
      traces/spanmetrics:
        receivers: [forward/traces]
        exporters: [spanmetrics]
      metrics/spanmetrics:
        receivers: [spanmetrics]
        processors: [memory_limiter, resource/drop, batch]
        exporters: [otlphttp/metrics-backend]
      metrics:
        receivers: [otlp]
        processors: [memory_limiter, resource/drop, batch]
        exporters: [otlphttp/metrics-backend]
```

</details>

## Lessons and pain points

- **Compute span metrics before sampling.** Once traces are sampled per backend,
  RED metrics derived after sampling would be wrong. Running `spanmetrics` on
  the unsampled stream behind a `forward` connector kept dashboards and alerts
  accurate.
- **One sampling policy does not fit every backend.** A `forward` connector with
  one pipeline per backend let each store keep the share it needs: full traces
  in the trace backend, errors plus a small baseline elsewhere.
- **Tail sampling needs trace-aware load balancing.** Spans of one trace come
  from many services on many nodes and clusters. Without routing by trace ID
  they land on different gateway pods, and each pod decides on a fragment.
- **Sampling must be visible to engineers.** People need to know when a trace
  was not kept; logs and error tables keyed by trace ID fill the gap.
- **Semantic convention migrations move dashboards.** Moving from
  `http.server.duration` to `http.server.request.duration` changed metric names
  underneath existing views; the team handled both during the migration.

- **A shared trace changes incident calls.** When the BFF, the microservice
  behind it and a vendor product show up in one trace, the discussion moves from
  whose component is slow to what the trace shows.

## Advice for others

Based on Akbank's experience, a few lessons stand out:

- Start with zero-code instrumentation, and add manual spans only where the
  business flow is invisible (batch jobs, message consumers).
- Use the Operator for code you don't own: vendor, .NET and other-language
  applications joined the same traces as the bank's own Java BFF services
  without a code change on their side.
- Put a gateway between applications and backends, so every processing or export
  change happens in Collector configuration rather than in application
  deployments.
- Agree on resource attributes early; `service.name` conventions and
  `deployment.environment.name` saved more time than any dashboard.
- Drop noise (health checks, scrape endpoints) and secret-bearing attributes at
  the node agent, before they cost network, memory and storage.
- Put team ownership on every span from pod labels with `k8sattributes`; it
  makes per-team views possible without asking teams to change their code.
- Propagate trace context into every place an engineer looks (logs and error
  tables), not only into the tracing backend.

## What's next

- **Mobile observability.** Most customers reach the bank through the mobile
  app. The goal is for a tap in the app and the backend trace it causes to be
  one end-to-end view.
- **Profiling.** The team plans to adopt the OpenTelemetry profiling signal, so
  CPU and memory profiles carry the same resource attributes as traces and can
  be opened from a slow span.
- **Upstream contributions.** The team has started contributing back to the
  project: a template fix in the [Collector Helm chart][helm-pr] and sum
  temporality support in the [Elasticsearch exporter][es-pr], both from the
  KubeCon NA 2026 ContribFest. The plan is to keep sending fixes upstream as
  gaps show up.

[helm-pr]: https://github.com/open-telemetry/opentelemetry-helm-charts/pull/2551
[es-pr]:
  https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/52989
[lb-exporter]:
  https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter
[tailsample-processor]:
  https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor
[spanmetrics-connector]:
  https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/spanmetricsconnector
[agent-otelbin]:
  https://www.otelbin.io/#config=receivers%3A*N__otlp%3A*N____protocols%3A*N______grpc%3A_%7B_endpoint%3A_0.0.0.0%3A4317_%7D*N______http%3A_%7B_endpoint%3A_0.0.0.0%3A4318_%7D*Nprocessors%3A*N__memory*_limiter%3A*N____%7B_check*_interval%3A_5s%2C_limit*_percentage%3A_80%2C_spike*_limit*_percentage%3A_25_%7D*N__filter/noise%3A_*H_drop_health_/_scrape_noise_at_the_node*N____error*_mode%3A_ignore*N____traces%3A*N______span%3A*N________-_IsMatch*Cattributes%5B%22http.route%22%5D%2C_%22.***Chealth%7Cactuator%7Cmetrics*D.**%22*D*N________-_IsMatch*Cattributes%5B%22url.path%22%5D%2C*N__________%22.***Cactuator%7Cmetrics%7Cprometheus%7Cswagger%7Cfavicon*D.**%22*D*N__resource/delete%3A_*H_command_lines_can_carry_secrets*N____attributes%3A*N______-_%7B_key%3A_process.command*_line%2C_action%3A_delete_%7D*N______-_%7B_key%3A_process.command*_args%2C_action%3A_delete_%7D*N__attributes/kafka*_key%3A_*H_business_codes_from_the_Kafka_message_key*N____actions%3A*N______-_key%3A_messaging.kafka.message.key*N________pattern%3A_%5E*C%3FP%3Cfunction*_code%3E%5B%5E%7C%5D%2B*D*N________action%3A_extract*N__k8sattributes%3A*N____extract%3A*N______metadata%3A*N________%5B*N__________k8s.pod.name%2C*N__________k8s.node.name%2C*N__________k8s.namespace.name%2C*N__________k8s.deployment.name%2C*N__________container.image.name%2C*N__________container.image.tag%2C*N________%5D*N______labels%3A_*H_team_ownership_on_every_span*N________-_%7B_tag*_name%3A_dev-team%2C_key%3A_dev-team%2C_from%3A_pod_%7D*N________-_%7B_tag*_name%3A_sre-team%2C_key%3A_sre-team%2C_from%3A_pod_%7D*N__batch%3A_%7B_send*_batch*_size%3A_4096%2C_send*_batch*_max*_size%3A_32768%2C_timeout%3A_5s_%7D*Nexporters%3A*N__otlphttp/lb%3A_*H_traces_-%3E_load-balancing_tier*N____endpoint%3A_*S%7Benv%3ALB*_COLLECTOR*_ENDPOINT%7D*N____sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_10%2C_queue*_size%3A_500000_%7D*N__otlphttp/gateway%3A_*H_metrics_-%3E_gateway_directly*N____endpoint%3A_*S%7Benv%3AGATEWAY*_COLLECTOR*_ENDPOINT%7D*N____sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_10%2C_queue*_size%3A_500000_%7D*Nservice%3A*N__pipelines%3A*N____traces%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A*N________%5B*N__________memory*_limiter%2C*N__________filter/noise%2C*N__________resource/delete%2C*N__________attributes/kafka*_key%2C*N__________k8sattributes%2C*N__________batch%2C*N________%5D*N______exporters%3A_%5Botlphttp/lb%5D*N____metrics%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%2C_resource/delete%2C_batch%5D*N______exporters%3A_%5Botlphttp/gateway%5D
[lb-otelbin]:
  https://www.otelbin.io/#config=receivers%3A*N__otlp%3A*N____protocols%3A*N______grpc%3A_%7B_endpoint%3A_0.0.0.0%3A4317_%7D*N______http%3A_%7B_endpoint%3A_0.0.0.0%3A4318_%7D*Nexporters%3A*N__loadbalancing/traces%3A*N____routing*_key%3A_traceID_*H_all_spans_of_a_trace_-%3E_same_gateway_pod*N____protocol%3A*N______otlp%3A*N________tls%3A_%7B_insecure%3A_true_%7D*N________timeout%3A_15s*N________sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_20%2C_queue*_size%3A_3000_%7D*N________retry*_on*_failure%3A*N__________%7B*N____________enabled%3A_true%2C*N____________initial*_interval%3A_5s%2C*N____________max*_interval%3A_30s%2C*N____________max*_elapsed*_time%3A_60s%2C*N__________%7D*N____resolver%3A*N______k8s%3A*N________service%3A_otel-gateway-collector-headless*N________ports%3A_%5B4317%5D*Nprocessors%3A*N__memory*_limiter%3A*N____%7B_check*_interval%3A_1s%2C_limit*_percentage%3A_85%2C_spike*_limit*_percentage%3A_25_%7D*N__batch%3A_%7B_send*_batch*_size%3A_2048%2C_send*_batch*_max*_size%3A_4096%2C_timeout%3A_5s_%7D*Nservice%3A*N__pipelines%3A*N____traces%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%2C_batch%5D*N______exporters%3A_%5Bloadbalancing/traces%5D
[gateway-otelbin]:
  https://www.otelbin.io/#config=receivers%3A*N__otlp%3A*N____protocols%3A*N______grpc%3A_%7B_endpoint%3A_0.0.0.0%3A4317_%7D*N______http%3A_%7B_endpoint%3A_0.0.0.0%3A4318_%7D*Nconnectors%3A*N__forward/traces%3A_%7B%7D_*H_one_input%2C_fan-out_to_per-backend_pipelines*N__spanmetrics%3A_*H_RED_metrics_from_every_span%2C_before_sampling*N____histogram%3A*N______explicit%3A*N________%7B_buckets%3A_%5B5ms%2C_10ms%2C_50ms%2C_100ms%2C_250ms%2C_500ms%2C_1s%2C_2s%2C_5s%2C_10s%5D_%7D*N______unit%3A_s*N____dimensions%3A*N______-_%7B_name%3A_http.request.method%2C_default%3A_GET_%7D*N______-_name%3A_http.response.status*_code*N______-_name%3A_http.route*N______-_name%3A_server.address*N____exemplars%3A_%7B_enabled%3A_true_%7D*N____metrics*_flush*_interval%3A_60s*N____metrics*_expiration%3A_15m*Nprocessors%3A*N__memory*_limiter%3A*N____%7B_check*_interval%3A_5s%2C_limit*_percentage%3A_80%2C_spike*_limit*_percentage%3A_25_%7D*N__resource/drop%3A*N____%7B_attributes%3A_%5B%7B_key%3A_service.instance.id%2C_action%3A_delete_%7D%5D_%7D*N__attributes/drop%3A*N____actions%3A*N______-_%7B_key%3A_messaging.kafka.message.offset%2C_action%3A_delete_%7D*N______-_%7B_key%3A_thread.id%2C_action%3A_delete_%7D*N__tail*_sampling/inhouse%3A*N____decision*_wait%3A_15s*N____num*_traces%3A_200000*N____policies%3A*N______-_%7B*N__________name%3A_errors%2C*N__________type%3A_status*_code%2C*N__________status*_code%3A_%7B_status*_codes%3A_%5BERROR%5D_%7D%2C*N________%7D*N______-_%7B*N__________name%3A_baseline%2C*N__________type%3A_probabilistic%2C*N__________probabilistic%3A_%7B_sampling*_percentage%3A_5_%7D%2C*N________%7D*N__tail*_sampling/trace-backend%3A*N____decision*_wait%3A_15s*N____num*_traces%3A_200000*N____policies%3A*N______-_name%3A_hot-path-10pct_*H_highest-volume_mobile-path_services*N________type%3A_and*N________and%3A*N__________and*_sub*_policy%3A*N____________-_%7B*N________________name%3A_hot-path%2C*N________________type%3A_string*_attribute%2C*N________________string*_attribute%3A*N__________________%7B*N____________________key%3A_service.name%2C*N____________________values%3A_%5B%27mobile-.**%27%5D%2C*N____________________enabled*_regex*_matching%3A_true%2C*N__________________%7D%2C*N______________%7D*N____________-_%7B*N________________name%3A_ten-pct%2C*N________________type%3A_probabilistic%2C*N________________probabilistic%3A_%7B_sampling*_percentage%3A_10_%7D%2C*N______________%7D*N______-_name%3A_hot-path-errors*N________type%3A_and*N________and%3A*N__________and*_sub*_policy%3A*N____________-_%7B*N________________name%3A_hot-path%2C*N________________type%3A_string*_attribute%2C*N________________string*_attribute%3A*N__________________%7B*N____________________key%3A_service.name%2C*N____________________values%3A_%5B%27mobile-.**%27%5D%2C*N____________________enabled*_regex*_matching%3A_true%2C*N__________________%7D%2C*N______________%7D*N____________-_%7B*N________________name%3A_errors%2C*N________________type%3A_status*_code%2C*N________________status*_code%3A_%7B_status*_codes%3A_%5BERROR%5D_%7D%2C*N______________%7D*N______-_name%3A_everything-else_*H_all_other_services%2C_kept_in_full*N________type%3A_string*_attribute*N________string*_attribute%3A*N__________%7B*N____________key%3A_service.name%2C*N____________values%3A_%5B%27mobile-.**%27%5D%2C*N____________enabled*_regex*_matching%3A_true%2C*N____________invert*_match%3A_true%2C*N__________%7D*N__batch%3A_%7B_send*_batch*_size%3A_8192%2C_send*_batch*_max*_size%3A_16384%2C_timeout%3A_10s_%7D*Nexporters%3A*N__otlp/inhouse%3A*N____endpoint%3A_dns%3A///inhouse-ingest-headless.example.internal%3A4317*N____balancer*_name%3A_round*_robin_*H_client-side_gRPC_balancing_across_ingest_pods*N____tls%3A_%7B_insecure%3A_true_%7D*N__otlp/trace-backend%3A*N____endpoint%3A_trace-backend.example.internal%3A4317*N____sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_10%2C_queue*_size%3A_500000_%7D*N____tls%3A_%7B_insecure%3A_true_%7D*N__otlphttp/metrics-backend%3A*N____metrics*_endpoint%3A_https%3A//metrics-backend.example.internal/v1/metrics*Nservice%3A*N__pipelines%3A*N____traces/in%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%5D*N______exporters%3A_%5Bforward/traces%5D*N____traces/inhouse%3A*N______receivers%3A_%5Bforward/traces%5D*N______processors%3A*N________%5Btail*_sampling/inhouse%2C_resource/drop%2C_attributes/drop%2C_batch%5D*N______exporters%3A_%5Botlp/inhouse%5D*N____traces/trace-backend%3A*N______receivers%3A_%5Bforward/traces%5D*N______processors%3A*N________%5Btail*_sampling/trace-backend%2C_resource/drop%2C_attributes/drop%2C_batch%5D*N______exporters%3A_%5Botlp/trace-backend%5D*N____traces/spanmetrics%3A*N______receivers%3A_%5Bforward/traces%5D*N______exporters%3A_%5Bspanmetrics%5D*N____metrics/spanmetrics%3A*N______receivers%3A_%5Bspanmetrics%5D*N______processors%3A_%5Bmemory*_limiter%2C_resource/drop%2C_batch%5D*N______exporters%3A_%5Botlphttp/metrics-backend%5D*N____metrics%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%2C_resource/drop%2C_batch%5D*N______exporters%3A_%5Botlphttp/metrics-backend%5D
