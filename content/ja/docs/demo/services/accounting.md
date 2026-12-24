---
title: 会計サービス
linkTitle: 会計
aliases: [accountingservice]
default_lang_commit: 183b94bdc77ff12a9da51b7aeb58eac2492d555c
cSpell:ignore: CORECLR PLAINTEXT SASL SCRAM
---

このサービスは、販売された商品の合計金額を計算します。
この計算は現在モックされており、受注した注文が出力されます。
Kafka からレコードを取得すると、データベース（PostgreSQL）に保存されます。

[Accounting Service](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/accounting/)

## 自動計装 {#auto-instrumentation}

このサービスは、Kafka などのライブラリを自動的に計装し、OpenTelemetry SDK を設定するために、OpenTelemetry .NET Automatic Instrumentation に依存しています。
計装は NuGet パッケージ [OpenTelemetry.AutoInstrumentation](https://www.nuget.org/packages/OpenTelemetry.AutoInstrumentation) を通じて追加され、`instrument.sh` から取得される環境変数によって有効化されます。
このインストール方法を使用することで、すべての計装の依存関係がアプリケーションと適切に整合されることも保証されます。

起動時に、サービスは `DOTNET_`、`CORECLR_`、`OTEL_`、`KAFKA_` の環境変数を出力します。
これは計装の設定を確認するのに役立ちます。
`OTEL_EXPORTER_OTLP_HEADERS` や `KAFKA_SASL_PASSWORD` のように、変数名からシークレットを含むと分かる場合、その値は `[REDACTED]` と表示されます。

## Kafka 接続 {#kafka-connection}

このサービスは `KAFKA_ADDR` で指定された Kafka ブローカーに接続し、`KAFKA_TOPIC` で指定されたトピックから注文を読み取ります。
以下のオプションの環境変数は、TLS および SASL 認証を必要とする Kafka クラスターに対して設定します。

- `KAFKA_SECURITY_PROTOCOL`: `PLAINTEXT`（未設定時のデフォルト）、`SSL`、`SASL_PLAINTEXT`、または `SASL_SSL`。
- `KAFKA_SASL_MECHANISM`: `PLAIN`（デフォルト）、`SCRAM-SHA-256`、または `SCRAM-SHA-512`。
  `SASL_PLAINTEXT` または `SASL_SSL` の場合にのみ有効です。
- `KAFKA_SASL_USERNAME` と `KAFKA_SASL_PASSWORD`: SASL セキュリティプロトコルが選択されている場合に必要な認証情報。
- `KAFKA_SSL_CA_LOCATION`: `SSL` および `SASL_SSL` 接続用の CA バンドルへのオプションのパス。
  たとえば、プライベート CA に使用します。

サポートされていない値を指定した場合や、SASL セキュリティプロトコルを指定せずに SASL を設定した場合、その設定が黙って無視されることはなく、サービスの起動が失敗します。

## パブリッシング {#publishing}

Docker ビルドは、ターゲットアーキテクチャに対応するネイティブ計装コンポーネントを含めるために、`dotnet publish` に Linux ランタイム識別子を渡します。

```sh
dotnet publish "./Accounting/Accounting.csproj" -r linux-$TARGETARCH -c $BUILD_CONFIGURATION --no-restore -o /app/publish /p:UseAppHost=false
```
