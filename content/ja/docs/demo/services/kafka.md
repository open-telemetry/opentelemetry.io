---
title: Kafka
default_lang_commit: 118de82be468713e2bdbb037fa16d97957387d02
drifted_from_default: true
cSpell:ignore: Dotel PLAINTEXT SASL SCRAM
---

これはチェックアウトサービスと会計サービスおよび不正検知サービスを接続するためのメッセージキューサービスとして使用されます。

[Kafka サービスのソースコード](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/kafka/)

## 設定 {#configuration}

チェックアウトサービスが注文メッセージを生成し、会計サービスと不正検知サービスがそれを消費します。
3つのサービスはすべて、以下の環境変数を読み取って Kafka に接続します。

| 変数                      | デフォルト   | 説明                                                                                                                                                 |
| ------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KAFKA_ADDR`              | `kafka:9092` | Kafka ブローカーのアドレス。`.env` で設定されるデフォルトは、デモにバンドルされたブローカーです。                                                    |
| `KAFKA_TOPIC`             | `orders`     | チェックアウトが注文メッセージを送信し、会計サービスと不正検知サービスがメッセージを受信するトピック。                                               |
| `KAFKA_SECURITY_PROTOCOL` | `PLAINTEXT`  | `PLAINTEXT`、`SSL`、`SASL_PLAINTEXT`、または `SASL_SSL`。                                                                                            |
| `KAFKA_SASL_MECHANISM`    |              | `PLAIN`、`SCRAM-SHA-256`、または `SCRAM-SHA-512`。`SASL_PLAINTEXT` または `SASL_SSL` でのみ使用され、未設定の場合は `PLAIN` にフォールバックします。 |
| `KAFKA_SASL_USERNAME`     |              | `SASL_PLAINTEXT` または `SASL_SSL` で必須。                                                                                                          |
| `KAFKA_SASL_PASSWORD`     |              | `SASL_PLAINTEXT` または `SASL_SSL` で必須。                                                                                                          |

これらの変数は、プロデューサーとコンシューマーが同じブローカーとトピックに接続するよう、個々のサービスではなく `.env`（または `.env.override`）で設定してください。

デモにバンドルされたブローカーは `kafka:9092` でプレーンテキスト接続のみを受け付けます。
TLS または SASL を使用するには、`KAFKA_SECURITY_PROTOCOL` で選択したプロトコルを使用するブローカーリスナーのアドレスを `KAFKA_ADDR` に設定してください。
アドレスとセキュリティプロトコルがリスナーと一致しない場合、サービスは Kafka に接続できません。

`PLAINTEXT` および `SSL` 接続では `KAFKA_SASL_*` 変数を未設定のままにしてください。
SASL セキュリティプロトコルを使用せずにこれらの変数のいずれかを設定すると、会計サービスは起動に失敗します。

各サービスがこれらの設定をどのように適用するかについては、[会計サービス](../accounting/#kafka-connection)、[チェックアウトサービス](../checkout/)、[不正検知サービス](../fraud-detection/)のサービスページを参照してください。

## 自動計装 {#auto-instrumentation}

このサービスは、OpenTelemetry Java エージェントと組み込みの [JMX Metric Insight Module](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/jmx-metrics/javaagent) を使用して、[Kafka ブローカーメトリクス](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/library/kafka-broker.md)をキャプチャし、OTLP 経由で Collector に送信します。

エージェントは `-javaagent` コマンドライン引数を使用してプロセスに渡されます。
コマンドライン引数は `Dockerfile` 内の `KAFKA_OPTS` を通じて追加されます。

```dockerfile
ENV KAFKA_OPTS="-javaagent:/tmp/opentelemetry-javaagent.jar -Dotel.jmx.target.system=kafka-broker"
```
