---
title: フロントエンドプロキシ（Envoy）
linkTitle: フロントエンドプロキシ
aliases: [frontendproxy]
default_lang_commit: f73e978990fab2417d9ee6a232d9333cc536b62d
---

フロントエンドプロキシは、フロントエンド、Jaeger、Grafana、負荷生成ツール、フィーチャーフラグサービス、OpAMP サーバー UI、チャットボットなどのユーザー向け Web インターフェイスのリバースプロキシとして使用されます。
また、ブラウザーテレメトリーを OpenTelemetry コレクターに転送します。

[フロントエンドプロキシの設定ソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/frontend-proxy/)

## OpenTelemetry の有効化 {#enabling-opentelemetry}

Envoy がリクエストを受信するたびにスパンを生成できるようにするには、以下の設定が必要です。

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

Envoy は OTLP/HTTP 経由で OpenTelemetry コレクターにスパンをエクスポートします。
`OTEL_COLLECTOR_HOST` と `OTEL_COLLECTOR_PORT_HTTP` は環境変数を通じて渡されます。
環境リソースディテクターは、`OTEL_RESOURCE_ATTRIBUTES` に設定されたリソース属性をスパンに追加します。

## アクセスログ {#access-logs}

Envoy は、同じ `opentelemetry_collector_http` クラスターを使用して、OTLP/HTTP 経由で OpenTelemetry コレクターにアクセスログもエクスポートします。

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

## ブラウザーテレメトリー {#browser-telemetry}

フロントエンドのブラウザー計装は、OTLP/HTTP 経由でフロントエンドプロキシの `/otlp-http/` パスにトレースとログをエクスポートします。
プロキシはその接頭辞を取り除き、リクエストを OpenTelemetry コレクターの OTLP/HTTP ポートに転送します。

```yaml
routes:
  - match: { prefix: '/otlp-http/' }
    route: { cluster: opentelemetry_collector_http, prefix_rewrite: '/' }
```

ブラウザーエクスポーターのエンドポイントは、フロントエンドサービスの `PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` と `PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` 環境変数で設定されます。
Docker Compose デプロイメントでは、`http://localhost:8080/otlp-http/v1/traces` と `http://localhost:8080/otlp-http/v1/logs` に設定されます。
