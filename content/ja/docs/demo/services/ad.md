---
title: 広告サービス
linkTitle: 広告
aliases: [adservice]
default_lang_commit: d397a55ba4ad03138ea7c987d02e6ad46440e161
---

このサービスは、コンテキストキーに基づいてユーザーに表示する適切な広告を決定します。
広告はストアで販売されている商品に対するものです。

[広告サービスのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/ad/)

## 自動計装 {#auto-instrumentation}

このサービスは、gRPC などのライブラリを自動的に計装し、OpenTelemetry SDK を設定するために、OpenTelemetry Java エージェントに依存しています。
エージェントは `-javaagent` コマンドライン引数を使用してプロセスに渡されます。
コマンドライン引数は `Dockerfile` の `JAVA_TOOL_OPTIONS` を通じて追加され、自動生成された Gradle 起動スクリプトで利用されます。

```dockerfile
ENV JAVA_TOOL_OPTIONS="-javaagent:/usr/src/app/opentelemetry-javaagent.jar -Xmx128m -Xss512k -XX:TieredStopAtLevel=1"
```

### 宣言的設定 {#declarative-configuration}

`OTEL_*` 環境変数のかわりに、Java エージェントは[宣言的設定ファイル](/docs/zero-code/java/agent/declarative-configuration/)で設定します。
デモリポジトリのルートにある `otel-config.yml` ファイルです。
Docker Compose はこのファイルをコンテナにマウントし、`OTEL_CONFIG_FILE` を通じてエージェントに参照先を指定します。

```yaml
ad:
  environment:
    - OTEL_CONFIG_FILE=/otel-config.yml
  volumes:
    - ./otel-config.yml:/otel-config.yml
```

このファイルは `OTEL_EXPORTER_OTLP_ENDPOINT` や `OTEL_RESOURCE_ATTRIBUTES` などの環境変数を参照し、`service` リソースディテクターは `OTEL_SERVICE_NAME` を読み取るため、これらの環境変数は引き続き設定が必要です。
`instrumentation/development.java` セクションには Java エージェント固有の設定が含まれています。

```yaml
instrumentation/development:
  java:
    log4j_appender:
      mdc_attributes/development:
        included:
          - demo.ad.request_type
          - demo.ad.response_type
    otel_sdk:
      internal_telemetry_version: latest
```

- `log4j_appender` は、リストされた Log4j コンテキスト（MDC）エントリをログレコードの属性としてキャプチャします。
  [ログ](#logs)を参照してください。
- `otel_sdk.internal_telemetry_version` は SDK の実験的なセルフオブザーバビリティメトリクス（`otel.sdk.*`）を有効にします。

## トレース {#traces}

### 自動計装されたスパンへの属性の追加 {#add-attributes-to-auto-instrumented-spans}

自動計装されたコードの実行中に、コンテキストから現在のスパンを取得できます。

```java
Span span = Span.current();
```

スパンへの属性の追加は、スパンオブジェクトの `setAttribute` を使用して行います。
`getAds` 関数では、スパンに複数の属性が追加されます。

```java
span.setAttribute("demo.ad.context_keys", req.getContextKeysList().toString());
span.setAttribute("demo.ad.context_keys.count", req.getContextKeysCount());
```

### スパンイベントの追加 {#add-span-events}

スパンへのイベントの追加は、スパンオブジェクトの `addEvent` を使用して行います。
`getAds` 関数では、例外がキャッチされたときに属性付きのイベントが追加されます。

```java
span.addEvent("Error", Attributes.of(AttributeKey.stringKey("exception.message"), e.getMessage()));
```

### スパンステータスの設定 {#setting-span-status}

操作の結果がエラーの場合、スパンオブジェクトの `setStatus` を使用して、スパンステータスを適切に設定する必要があります。
`getAds` 関数では、例外がキャッチされたときにスパンステータスが設定されます。

```java
span.setStatus(StatusCode.ERROR);
```

### 新しいスパンの作成 {#create-new-spans}

新しいスパンは `Tracer.spanBuilder("spanName").startSpan()` を使用して作成および開始できます。
新しく作成されたスパンは `Span.makeCurrent()` を使用してコンテキストに設定する必要があります。
`getRandomAds` 関数は、新しいスパンを作成し、コンテキストに設定し、操作を実行し、最後にスパンを終了します。

```java
// 新しいスパンを手動で作成して開始する
Tracer tracer = GlobalOpenTelemetry.getTracer("ad");
Span span = tracer.spanBuilder("getRandomAds").startSpan();

// スパンをコンテキストに配置し、子スパンが開始された場合に親が適切に設定されるようにする
try (Scope ignored = span.makeCurrent()) {

  Collection<Ad> allAds = adsMap.values();
  for (int i = 0; i < MAX_ADS_TO_SERVE; i++) {
    ads.add(Iterables.get(allAds, random.nextInt(allAds.size())));
  }
  span.setAttribute("demo.ad.count", ads.size());

} finally {
  span.end();
}
```

## メトリクス {#metrics}

### メトリクスの初期化 {#initializing-metrics}

スパンの作成と同様に、メトリクスを作成する最初のステップは `Meter` インスタンスの初期化です。
たとえば `GlobalOpenTelemetry.getMeter("ad")` を使用します。
そこから、`Meter` インスタンスで利用可能なさまざまなビルダーメソッドを使用して、目的のメトリクス計装を作成します。
例：

```java
meter
  .counterBuilder("demo.ad.requests")
  .setDescription("Counts ad requests by request and response type")
  .build();
```

### OTel 以外のカスタムメトリクスの橋渡し（Prometheus クライアントライブラリ） {#bridging-non-otel-custom-metrics-prometheus-client-library}

広告サービスは、OpenTelemetry SDK のかわりに [Prometheus Java クライアントライブラリ](https://github.com/prometheus/client_java)を使用して、少数のカスタムメトリクスも公開しています。
これらのメトリクスは別の HTTP エンドポイント（`AD_PROMETHEUS_PORT` の `/metrics`、デフォルトは `9465`）で公開され、OpenTelemetry Collector の [`prometheus` レシーバー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/prometheusreceiver)によってスクレイプされ、OTel SDK メトリクスと同じパイプラインに転送されます。

```java
private static final Counter adsServedCounter =
    Counter.builder()
        .name("demo_ad_served_total")
        .help("Total number of ads served, labeled by category")
        .labelNames("category")
        .register();

HTTPServer prometheusServer =
    HTTPServer.builder().port(prometheusPort).buildAndStart();
```

> [!NOTE]
>
> これは **OTel 導入時によくあるパターン**を示すために意図的に含まれています。
> 組織は、ライブラリ、サードパーティのエクスポーター、またはレガシーサービスにすでに大量の Prometheus 計装を持っていることが多く、すべてを一から書き直すことなく、それらのメトリクスを OpenTelemetry ネイティブのパイプラインに取り込みたいと考えています。
> Collector の `prometheus` レシーバーは、これを可能にする橋渡しです。

これを接続する Collector の設定は次のとおりです。

```yaml
receivers:
  prometheus/ad:
    config:
      scrape_configs:
        - job_name: ad
          scrape_interval: 10s
          static_configs:
            - targets: ['ad:${env:AD_PROMETHEUS_PORT}']
```

Prometheus レシーバーがスクレイプしたメトリクスは、スクレイプジョブの `service.name`（`ad`）を持ちますが、`service.namespace` を持ちません。
コレクターの `transform/scraped_metrics_resource` プロセッサーがこれらのメトリクスに `service.namespace` を設定し、サービスが OTLP で送信するメトリクスと同じ `opentelemetry-demo/ad` Prometheus ジョブを共有するようにします。

```yaml
transform/scraped_metrics_resource:
  error_mode: ignore
  metric_statements:
    - context: resource
      conditions:
        - (attributes["service.name"] == "ad" or attributes["service.name"] ==
          "flagd") and attributes["service.namespace"] == nil
      statements:
        - set(attributes["service.namespace"], "${env:OTEL_SERVICE_NAMESPACE}")
```

> [!TIP]
>
> **推奨事項**：これは*過渡的な*パターンとして扱ってください。
> 新しいカスタムメトリクスには、OpenTelemetry SDK を直接使用してください。
> 既存の Prometheus クライアントメトリクスについては、周辺のコードに手を加える際に段階的に移行するか、集中的なリファクタリングで対応してください。
>
> OpenTelemetry と Prometheus のテレメトリーを混在させる際のよくある課題：
>
> - **ID の不一致**：`service.name` と `service.instance.id` が2つのパイプライン間で一致しない可能性があります。
> - **二重のメンタルモデル**：Prometheus と OTel は異なる概念（ラベルと属性、異なるセマンティック規約）を使用し、API、取り込みパイプライン、そして場合によっては異なるエンリッチメントルールが別々に存在します。
> - **一貫性のないコード**：古いメトリクスに Prometheus クライアントの呼び出しを使い、新しいメトリクスに OTel API の呼び出しを使うと、コードベースに統一的なスタイルがなくなります。

### 現在生成されているメトリクス {#current-metrics-produced}

以下のメトリクス名はすべて、Prometheus/Grafana では `.` 文字が `_` に変換されて表示されることに注意してください。

#### カスタムメトリクス {#custom-metrics}

現在利用可能なカスタムメトリクスは以下のとおりです。

- `demo.ad.requests`（OpenTelemetry SDK）：広告リクエストのカウンターで、リクエストがコンテキストキーでターゲット指定されたかどうか、およびレスポンスがターゲット広告かランダム広告かを示すディメンションを持ちます。
- `demo_ad_served_total`（Prometheus クライアントライブラリ、Collector によりスクレイプ）：配信された広告のカウンターで、`category`（例：`telescopes`、`binoculars`、`random`）でラベル付けされています。
  上記の [OTel 以外のカスタムメトリクスの橋渡し](#bridging-non-otel-custom-metrics-prometheus-client-library)を参照してください。

#### 自動計装メトリクス {#auto-instrumented-metrics}

アプリケーションで利用可能な自動計装メトリクスは以下のとおりです。

- [JVM のランタイムメトリクス](/docs/specs/semconv/runtime/jvm-metrics/)
- [RPC のレイテンシーメトリクス](/docs/specs/semconv/rpc/rpc-metrics/#rpc-server)
- SDK のセルフオブザーバビリティメトリクス（`otel.sdk.*`）。
  [宣言的設定](#declarative-configuration)で有効化されます。

## ログ {#logs}

広告サービスは Log4J を使用しており、OTel Java エージェントによって自動的に設定されます。

ログレコードにトレースコンテキストが含まれるため、ログとトレースの相関が可能です。

広告を配信する際、`getAds` 関数はログ出力の前にリクエストタイプとレスポンスタイプを Log4j コンテキストに格納します。

```java
try (CloseableThreadContext.Instance ignored =
    CloseableThreadContext.put("demo.ad.request_type", adRequestType.name())
        .put("demo.ad.response_type", adResponseType.name())) {
  if (adResponseType == AdResponseType.TARGETED) {
    logger.info("Served {} ads for context keys {} in {} ms", allAds.size(), req.getContextKeysList(), durationMs);
  } else if (adRequestType == AdRequestType.TARGETED) {
    logger.info("Served {} random ads for unmatched context keys {} in {} ms", allAds.size(), req.getContextKeysList(), durationMs);
  } else {
    logger.info("Served {} random ads in {} ms", allAds.size(), durationMs);
  }
}
```

Java エージェントは、[宣言的設定](#declarative-configuration)の `log4j_appender` セクションを通じて、これらのコンテキストエントリをログレコードの属性としてキャプチャするよう設定されています。
