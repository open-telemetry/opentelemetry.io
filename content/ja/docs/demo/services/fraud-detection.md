---
title: 不正検知サービス
linkTitle: 不正検知
aliases: [frauddetectionservice]
default_lang_commit: 83d764be00a1fc6553902c0da0059b32c7eb92ee
cSpell:ignore: JAAS PLAINTEXT SASL SCRAM
---

このサービスは受信した注文を分析し、悪意のある顧客を検出します。
これはモックのみであり、サービスは Kafka から注文を消費し、ビジネスメトリクスを記録し、消費した各レコードをログに出力します。

[不正検知サービスのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/fraud-detection/)

## 自動計装 {#auto-instrumentation}

このサービスは、Kafka や Log4j などのライブラリを自動的に計装し、OpenTelemetry SDK を設定するために、OpenTelemetry Java エージェントに依存しています。
エージェントは `-javaagent` コマンドライン引数を使用してプロセスに渡されます。
この引数は `Dockerfile` の `JAVA_TOOL_OPTIONS` 環境変数を通じて追加されます。
JVM はサービスのシャドウ JAR を起動する際にこの設定を読み取ります。

```dockerfile
ENV JAVA_TOOL_OPTIONS="-javaagent:/usr/src/app/opentelemetry-javaagent.jar -Xmx180m"
```

## Kafka 接続 {#kafka-connection}

このサービスは `KAFKA_ADDR` に設定された Kafka ブローカーから注文を消費します。
`KAFKA_ADDR` の設定は必須です。
トピックは `KAFKA_TOPIC`（デフォルトは `orders`）で設定します。
以下のオプション環境変数は、TLS および SASL 認証を必要とする Kafka クラスター向けに設定できます。

- `KAFKA_SECURITY_PROTOCOL`: `PLAINTEXT`（未設定時のデフォルト）、`SSL`、`SASL_PLAINTEXT`、または `SASL_SSL`。
- `KAFKA_SASL_MECHANISM`: `PLAIN`（デフォルト）、`SCRAM-SHA-256`、または `SCRAM-SHA-512`。
  `SASL_PLAINTEXT` または `SASL_SSL` の場合のみ使用されます。
- `KAFKA_SASL_USERNAME` と `KAFKA_SASL_PASSWORD`: 認証情報。
  SASL セキュリティプロトコルが選択されている場合に必須です。
  サービスは Kafka クライアントの JAAS 設定を構築する前に、これらの値をエスケープします。

サポートされていない値、または認証情報なしの SASL セキュリティプロトコルを指定すると、サービスは起動時に失敗します。

このサービスはカスタムトラストストアを設定しないため、`SSL` および `SASL_SSL` では Kafka クライアントが JVM のデフォルトトラストストアに対してブローカー証明書を検証します。
プライベート認証局（CA）が発行した証明書を持つブローカーに接続するには、JVM がその CA を信頼している必要があります。

## トレース {#traces}

Java エージェントは Kafka コンシューマーを計装します。
デモではこのサービスに対して、受信テレメトリーと実験的な Kafka スパン属性を有効にしています。

```yaml
- OTEL_INSTRUMENTATION_KAFKA_EXPERIMENTAL_SPAN_ATTRIBUTES=true
- OTEL_INSTRUMENTATION_MESSAGING_EXPERIMENTAL_RECEIVE_TELEMETRY_ENABLED=true
```

受信テレメトリーが有効な場合、エージェントはレコードを返す各ポーリングに対して `orders receive` スパンを作成し、各注文に対してその `orders receive` スパンの子として `orders process` スパンを作成します。
各 `orders process` スパンは、注文を生成したチェックアウトサービスの `orders publish` スパンに対して、親子関係ではなくスパンリンクを持ちます。
Jaeger でチェックアウトから不正検知までの注文を追跡するには、`orders process` スパンを探してください。

## メトリクス {#metrics}

### カスタムメトリクス {#custom-metrics}

このサービスは、消費するすべての注文に対して OpenTelemetry API を使用してビジネスメトリクスを記録します。
Java エージェントが SDK を提供し、メトリクスをエクスポートします。
計装は `fraud-detection` という名前の `Meter` から作成されます。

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

以下のカスタムメトリクスが利用可能です。

- `demo.business.orders`（`long` カウンター、単位 `{order}`）: 処理された注文数。
  注文ごとに1つインクリメントされます。
- `demo.business.sales`（`double` カウンター、単位 `{currency}`）: 注文された商品の金額。
  商品価格に数量を掛けて計算され、送料は含まれません。
  `currency` 属性（例: `USD`）により、異なる通貨の金額が区別されます。

ID のない注文、または無効な価格や数量を持つ注文はカウントされず、サービスはかわりに警告をログに出力します。
カウンターはサービスの再起動時にリセットされ、Kafkaメッセージが再生されると、同じ注文が再度カウントされる可能性があります。
メトリクスは注文コンシューマーによって記録されるため、`kafkaConsumerDead` フィーチャーフラグはメトリクスを一時停止し、`kafkaQueueProblems` フィーチャーフラグはメトリクスを遅延させます。

### 自動計装メトリクス {#auto-instrumented-metrics}

Java エージェントは [JVM のランタイムメトリクス](/docs/specs/semconv/runtime/jvm-metrics/)を提供します。
このサービスではSDKのセルフオブザーバビリティメトリクスも有効にしており、これらのメトリクスは[セルフオブザーバビリティダッシュボード](/docs/demo/self-observability-dashboard/)に表示されます。

## ログ {#logs}

このサービスは、Javaエージェントによって自動的に設定されるLog4jを使用してログを出力します。
エージェントはスパンがアクティブな間に書き込まれたログレコードにトレース ID とスパン ID を追加し、トレースとのログ相関を可能にします。
レコードごとのログは `orders process` スパン内で書き込まれるため、トレースコンテキストが含まれます。
スパンの外部で書き込まれたログ（コンシューマーがコンシューマーグループを離脱して再参加する場合や、ポーリングの失敗など）には、トレース ID とスパン ID は含まれません。

コンシューマーループは Kafka トピックとコンシューマーグループを Log4j のスレッドコンテキストに設定します。

```kotlin
CloseableThreadContext.put("messaging.destination.name", topic)
    .put("messaging.consumer.group.name", groupID).use {
```

`Dockerfile` は Java エージェントがこれらの値を `messaging.destination.name` および `messaging.consumer.group.name` ログレコード属性としてエクスポートするように設定します。

```dockerfile
ENV OTEL_INSTRUMENTATION_LOG4J_APPENDER_EXPERIMENTAL_MDC_ATTRIBUTES_INCLUDED="messaging.destination.name,messaging.consumer.group.name"
```

このサービスは以下のイベントをログに出力します。

- 消費した各レコード（注文 ID、トピック、パーティション、オフセット、消費したレコードの累計数を含む）。
- `kafkaQueueProblems` フィーチャーフラグがオンの間、レコードごとの処理遅延を警告として出力。
- `kafkaConsumerDead` フィーチャーフラグがオン・オフされた際の、コンシューマーのコンシューマーグループからの離脱と再参加。
- Kafka ポーリングの失敗をエラーとして出力。

## フィーチャーフラグ {#feature-flags}

このサービスは OpenFeature の flagd プロバイダーを通じて、以下のフィーチャーフラグを評価します。

- `kafkaQueueProblems`: 消費した各レコードの処理前に指定されたミリ秒数スリープし、コンシューマーラグを増加させます。
- `kafkaConsumerDead`: コンシューマーによるトピックのサブスクライブを解除し、フラグがオフになるまでポーリングを停止します。

詳細は[フィーチャーフラグ](/docs/demo/feature-flags/)を参照してください。
