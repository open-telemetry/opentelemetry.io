---
title: Frontend Proxy (Envoy)
linkTitle: Frontend Proxy
aliases: [frontendproxy]
---

The frontend proxy is used as a reverse proxy for user-facing web interfaces
such as the frontend, Jaeger, Grafana, load generator, feature flag service,
OpAMP server UI, and chatbot. It also forwards browser telemetry to the
OpenTelemetry Collector.

[Frontend proxy configuration source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/frontend-proxy/)

## Enabling OpenTelemetry

In order to enable Envoy to produce spans whenever receiving a request, the
following configuration is required:

```yaml
static_resources:
  listeners:
    - address:
        socket_address:
          address: '${ENVOY_ADDR}'
          port_value: ${ENVOY_PORT}
      filter_chains:
        - filters:
            - name: envoy.filters.network.http_connection_manager
              typed_config:
                '@type': type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
                codec_type: AUTO
                stat_prefix: ingress_http
                tracing:
                  spawn_upstream_span: true
                  provider:
                    name: envoy.tracers.opentelemetry
                    typed_config:
                      '@type': type.googleapis.com/envoy.config.trace.v3.OpenTelemetryConfig
                      http_service:
                        http_uri:
                          uri: http://${OTEL_COLLECTOR_HOST}:${OTEL_COLLECTOR_PORT_HTTP}/v1/traces
                          cluster: opentelemetry_collector_http
                          timeout: 0.250s
                      service_name: ${OTEL_SERVICE_NAME}
                      resource_detectors:
                        - name: envoy.tracers.opentelemetry.resource_detectors.environment
                          typed_config:
                            '@type': type.googleapis.com/envoy.extensions.tracers.opentelemetry.resource_detectors.v3.EnvironmentResourceDetectorConfig

  clusters:
    - name: opentelemetry_collector_http
      type: STRICT_DNS
      lb_policy: ROUND_ROBIN
      load_assignment:
        cluster_name: opentelemetry_collector_http
        endpoints:
          - lb_endpoints:
              - endpoint:
                  address:
                    socket_address:
                      address: ${OTEL_COLLECTOR_HOST}
                      port_value: ${OTEL_COLLECTOR_PORT_HTTP}
```

Envoy exports spans to the OpenTelemetry Collector over OTLP/HTTP, where
`OTEL_COLLECTOR_HOST` and `OTEL_COLLECTOR_PORT_HTTP` are passed via environment
variables. The environment resource detector adds the resource attributes set in
`OTEL_RESOURCE_ATTRIBUTES` to the spans.

## Access logs

Envoy also exports its access logs to the OpenTelemetry Collector over
OTLP/HTTP, using the same `opentelemetry_collector_http` cluster:

```yaml
access_log:
  - name: envoy.access_loggers.open_telemetry
    typed_config:
      '@type': 'type.googleapis.com/envoy.extensions.access_loggers.open_telemetry.v3.OpenTelemetryAccessLogConfig'
      stat_prefix: otel_envoy_access_log
      log_name: 'otel_envoy_access_log'
      http_service:
        http_uri:
          uri: http://${OTEL_COLLECTOR_HOST}:${OTEL_COLLECTOR_PORT_HTTP}/v1/logs
          cluster: opentelemetry_collector_http
          timeout: 0.250s
      resource_attributes:
        values:
          - key: 'service.name'
            value:
              string_value: ${OTEL_SERVICE_NAME}
          - key: 'service.namespace'
            value:
              string_value: ${OTEL_SERVICE_NAMESPACE}
      attributes:
        values:
          - key: 'event.name'
            value:
              string_value: 'proxy.access'
          - key: 'url.path'
            value:
              string_value: '%REQ(:PATH)%'
```

## Browser telemetry

The frontend's browser instrumentation exports traces and logs over OTLP/HTTP to
the `/otlp-http/` path of the frontend proxy. The proxy strips that prefix and
forwards the requests to the OpenTelemetry Collector's OTLP/HTTP port:

```yaml
routes:
  - match: { prefix: '/otlp-http/' }
    route: { cluster: opentelemetry_collector_http, prefix_rewrite: '/' }
```

The browser exporter endpoints are set with the
`PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` and
`PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` environment variables of the frontend
service. In the Docker Compose deployment, they are set to
`http://localhost:8080/otlp-http/v1/traces` and
`http://localhost:8080/otlp-http/v1/logs`.

## Storefront Assistant Route

Requests to `/api/assistant` are routed to the `frontend` cluster with
`timeout: 0s` to disable Envoy's default 15s route timeout so the frontend can
enforce its own two-minute deadline on buffered agent responses.
