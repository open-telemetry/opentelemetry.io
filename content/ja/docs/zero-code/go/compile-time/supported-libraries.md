---
title: サポートされているライブラリ
description: すぐに使える計装済みのライブラリとフレームワーク。
weight: 10
default_lang_commit: 71b8637a64e56dee380bca7647bdf7aed07182e8
# prettier-ignore
cSpell:ignore: amqp anthropics clickhouse genai gocql gofiber gonic labstack linode linodego logrus olivere openai rabbitmq runtimemetrics segmentio sirupsen uber
---

コンパイル時計装パッケージは [`opentelemetry-go-compile-contrib`](https://github.com/open-telemetry/opentelemetry-go-compile-contrib) リポジトリでホストされています。
アプリケーションまたはその依存関係が以下のサポートされているライブラリのいずれかを使用している場合、`otelc` はビルド時に対応する計装を自動的に検出して適用します。
また、`otelc pin` を使って `otel.instrumentation.go` に明示的に固定することもできます。

> [!NOTE]
>
> `opentelemetry-go-compile-contrib` のパッケージは、一般的に `otelc >= v1.2.0` が必要です。
> GLS に依存する計装（`go.opentelemetry.io/otel/sdk/trace`、`go.opentelemetry.io/otel/trace`、およびログ相関パッケージ）には `otelc >= v1.3.0` が必要です。

| カテゴリ                     | ライブラリまたはフレームワーク | インポートパス                                   | 計装対象の操作                                                               |
| ---------------------------- | ------------------------------ | ------------------------------------------------ | ---------------------------------------------------------------------------- |
| **HTTP / Web**               | HTTP（標準ライブラリ）         | `net/http`                                       | クライアントおよびサーバースパン、HTTP メトリクス                            |
|                              | Gin                            | `github.com/gin-gonic/gin`                       | サーバースパンへのルート情報の追加とエラーの記録                             |
|                              | Fiber                          | `github.com/gofiber/fiber/v2`                    | サーバースパン、ステータスコード、ルート                                     |
|                              | Echo                           | `github.com/labstack/echo/v4`                    | サーバースパンへのルート情報の追加とエラーの記録                             |
| **RPC とクラウド**           | gRPC                           | `google.golang.org/grpc`                         | クライアントおよびサーバー RPC スパンとメトリクス                            |
|                              | AWS SDK for Go v2              | `github.com/aws/aws-sdk-go-v2`                   | AWS SDK クライアントオペレーションスパン                                     |
|                              | Kubernetes クライアント        | `k8s.io/client-go`                               | Informer イベントハンドラースパン                                            |
|                              | Linode                         | `github.com/linode/linodego/v2`                  | HTTP クライアントスパン、所要時間のメトリクス                                |
|                              | Stripe                         | `github.com/stripe/stripe-go` (`v81`, `v82`)     | クライアントリクエストスパン、所要時間のメトリクス                           |
| **データベースとキャッシュ** | SQL データベース               | `database/sql`                                   | データベースクライアントスパン（クエリ、exec、トランザクション）             |
|                              | Redis                          | `github.com/redis/go-redis/v9`                   | Redis クライアントコマンドおよびパイプラインスパン                           |
|                              | MongoDB                        | `go.mongodb.org/mongo-driver` (`v1`, `v2`)       | MongoDB コマンドスパン、所要時間のヒストグラム（`v2`）                       |
|                              | Elastic                        | `github.com/olivere/elastic/v7`                  | Elasticsearch クライアントリクエストスパン                                   |
|                              | OpenSearch                     | `github.com/opensearch-project/opensearch-go/v5` | OpenSearch クライアントリクエストスパン                                      |
|                              | Cassandra (gocql)              | `github.com/apache/cassandra-gocql-driver/v2`    | Cassandra CQL クエリスパン                                                   |
|                              | ClickHouse                     | `github.com/ClickHouse/clickhouse-go/v2`         | ClickHouse クライアントスパン（ネイティブ API）                              |
| **メッセージング**           | Kafka                          | `github.com/segmentio/kafka-go`                  | Kafka プロデューサーおよびコンシューマーメッセージスパン                     |
|                              | RabbitMQ                       | `github.com/rabbitmq/amqp091-go`                 | RabbitMQ パブリッシュおよびコンシュームスパン                                |
| **GenAI**                    | OpenAI                         | `github.com/openai/openai-go` (`v1` – `v3`)      | クライアントスパン、トークン、ストリーミング                                 |
|                              | Anthropic                      | `github.com/anthropics/anthropic-sdk-go`         | クライアントメッセージスパン、トークン                                       |
|                              | Google GenAI                   | `google.golang.org/genai`                        | Gemini クライアントスパン、トークン、ストリーミング                          |
| **ログ（相関付け）**         | `log`（標準ライブラリ）        | `log`                                            | 標準ライブラリ `log` へのコンテキスト注入（`otelc >= v1.3.0`）               |
|                              | `slog`（標準ライブラリ）       | `log/slog`                                       | `slog` ハンドラーでの `trace_id` / `span_id`（`otelc >= v1.3.0`）            |
|                              | Logrus                         | `github.com/sirupsen/logrus`                     | Logrus での `trace_id` / `span_id` フィールド（`otelc >= v1.3.0`）           |
|                              | Zap                            | `go.uber.org/zap`                                | Zap での `trace_id` / `span_id` フィールド（`otelc >= v1.3.0`）              |
| **SDK とランタイム**         | OTel Init                      | `main` (`otel/init`)                             | 自動 SDK 初期化とランタイムメトリクス                                        |
|                              | OTel API                       | `go.opentelemetry.io/otel`                       | グローバルトレーサープロバイダーの保護                                       |
|                              | OTel SDK Trace                 | `go.opentelemetry.io/otel/sdk/trace`             | ゴルーチンローカルストレージ（GLS）を使ったスパンの追跡（`otelc >= v1.3.0`） |
|                              | OTel Trace                     | `go.opentelemetry.io/otel/trace`                 | `SpanFromContext` の GLS フォールバック（`otelc >= v1.3.0`）                 |

HTTP と gRPC の計装はスパンとメトリクスを生成し、サービス間の自動的な[コンテキスト伝搬](/docs/concepts/context-propagation/)を含みます。
計装は各ライブラリの OpenTelemetry [セマンティック規約](/docs/specs/semconv/)に従います。
Go ランタイムメトリクスはデフォルトで収集され、`OTEL_GO_DISABLED_INSTRUMENTATIONS` に `runtimemetrics` を追加することで無効にできます。

サポートされるライブラリバージョンのセットは、各計装のルールによって宣言されています。
最新の正確なリストについては、`opentelemetry-go-compile-contrib` リポジトリの[計装パッケージ](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/tree/main/instrumentation)を参照してください。

## ライブラリのリクエスト {#requesting-a-library}

使用しているライブラリがまだ計装されていない場合は、`opentelemetry-go-compile-contrib` で[フィーチャーリクエスト](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/issues)を作成してください。
自分で計装を追加することもできます。
リポジトリの[計装ガイド](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/blob/main/docs/instrument-guide.md)で、新しいライブラリのルール定義とフックの実装方法を説明しています。
