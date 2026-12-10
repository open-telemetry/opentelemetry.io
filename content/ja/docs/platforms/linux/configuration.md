---
title: 設定
weight: 20
description: Linux ホスト上の OpenTelemetry 自動計装をコレクターまたはバックエンドに向けます。
default_lang_commit: 7c6c5dcc0e0ff397a3fa798a909369cfd88bd59f
---

システムパッケージの[インストール](../installation/)後、[OpenTelemetry Injector](https://github.com/open-telemetry/opentelemetry-injector) はサポートされているアプリケーションを計装し、デフォルトで OTLP を使用してテレメトリーを `localhost` にエクスポートします。
ポート `4317` が OTLP/gRPC 用、ポート `4318` が OTLP/HTTP 用です。
このページでは、テレメトリーをバックエンドに届ける方法（ローカルコレクター経由または直接）と、それぞれにおける SDK の設定方法について説明します。

## ローカルコレクターの実行（推奨） {#run-a-local-collector}

推奨されるセットアップは、ホスト上で [OpenTelemetry コレクター](/docs/collector/)を実行し、`localhost` でテレメトリーを受信してバックエンドに転送することです。
こうすることで、ホスト上のすべてのアプリケーションが1つの送信先、1セットのクレデンシャル、そしてバッチ処理、リトライ、リソースのエンリッチメント、属性のスクラビングなど、データがホストを離れる前に処理を適用する1つの場所を共有できます。

> [!NOTE]
>
> コレクターはまだベースのメタパッケージには含まれていないため、別途インストールして実行する必要があります。
> セットアップするには、[Linux にコレクターをインストール](/docs/collector/install/binary/linux/)し、バックエンド向けのエクスポーターを[設定](/docs/collector/configuration/)してください。

ローカルコレクターを実行しない場合は、次のセクションで説明するように、SDK がバックエンドに直接エクスポートするよう設定してください。

## SDK の設定 {#configure-the-sdks}

このセクションの SDK 設定はすべて、インジェクター環境ファイル `/etc/opentelemetry/injector/default_env.conf` に記述します。
インジェクターは、このファイル内のすべての変数を、計装するすべてのプロセスに適用します。
ただし、プロセスが自身の環境でその変数をすでに設定している場合は除きます。
設定の変更を反映するには、アプリケーションを再起動してください。

### 設定ファイルを使用する方法 {#with-a-configuration-file}

SDK を設定する推奨の方法は、[宣言的設定](/docs/languages/sdk-configuration/declarative-configuration/)ファイルを使用することです。
一から書く必要はほとんどありません。
各言語パッケージには `/etc/opentelemetry/<language>/otel-config.yaml` にリファレンスファイルが用意されています。
`<language>` は `java`、`nodejs`、`dotnet`、または `python` です。
スキーマはすべての言語で同じですが、各リファレンスファイルにはその SDK が必要とするセクションのみが含まれています。
リファレンスファイルをコピーするか編集し、任意の場所に保存してください。

リファレンスファイルは OTLP/HTTP を使用してエクスポートし、エクスポーターのエンドポイント、ヘッダー、サービス名を標準の環境変数から読み取ります。
そのため、送信先は `default_env.conf` で設定します。

{{< tabpane text=true >}} {{% tab "ローカルコレクター" %}}

`OTEL_EXPORTER_OTLP_ENDPOINT` が設定されていない場合、リファレンスファイルは `http://localhost:4318` にエクスポートします。
ここでローカルコレクターが OTLP/HTTP を受信します。
特に設定する必要はありません。

{{% /tab %}} {{% tab バックエンド %}}

エンドポイントと、バックエンドが必要とするヘッダー（たとえば API キー）を設定します。

```conf
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp.example.com
OTEL_EXPORTER_OTLP_HEADERS=api-key=REPLACE_ME
```

リファレンスファイルは `OTEL_EXPORTER_OTLP_ENDPOINT` にシグナルパス（`/v1/traces` など）を付加します。
OTLP/HTTP エンドポイントのベース URL を設定してください。

{{% /tab %}} {{< /tabpane >}}

次に、`default_env.conf` に `OTEL_CONFIG_FILE` を追加して設定ファイルを有効化します。

```conf
OTEL_CONFIG_FILE=/etc/opentelemetry/config.yaml
```

> [!NOTE]
>
> .NET の場合、ファイルベースの設定には `OTEL_EXPERIMENTAL_FILE_BASED_CONFIGURATION_ENABLED=true` も必要です。
> これがないと、設定ファイルは警告なく無視されます。

`OTEL_CONFIG_FILE` が設定されると、SDK は設定ファイルが明示的に読み取る変数を除き、他の `OTEL_*` 環境変数を無視します。
サンプリングなど、その他の設定はすべて設定ファイル内で行ってください。

### 環境変数を使用する方法 {#with-environment-variables}

設定ファイルを使用しない場合は、`default_env.conf` に標準の OpenTelemetry [環境変数](/docs/languages/sdk-configuration/)を設定します。
`OTEL_EXPORTER_OTLP_PROTOCOL` を設定しない場合、Python の自動計装は OTLP/gRPC を使用してエクスポートしますが、他の言語は OTLP/HTTP を使用するため、明示的に設定してください。

{{< tabpane text=true >}} {{% tab "ローカルコレクター" %}}

SDK はデフォルトで `localhost` にエクスポートします。
すべての言語の SDK がテレメトリーをコレクターの OTLP/HTTP ポートに送信するよう、以下のとおり設定します。

```conf
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

{{% /tab %}} {{% tab バックエンド %}}

エンドポイント、プロトコル、およびバックエンドが必要とするヘッダー（たとえば API キー）を設定します。

```conf
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp.example.com
OTEL_EXPORTER_OTLP_HEADERS=api-key=REPLACE_ME
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

{{% /tab %}} {{< /tabpane >}}

`OTEL_RESOURCE_ATTRIBUTES` やサンプラーの設定など、他の SDK の動作も同じ方法で設定できます。

> [!NOTE]
>
> `default_env.conf` の変数はすべての計装されたプロセスに適用されます。
> そこで `OTEL_SERVICE_NAME` を設定すると、すべてのアプリケーションが同じサービス名を報告します。
> 各アプリケーションに名前を付けるには、アプリケーション自身の環境で `OTEL_SERVICE_NAME` を設定してください。
> たとえば、systemd ユニットの `Environment=` を使用します。

## 次のステップ {#next-steps}

- [OpenTelemetry コレクター](/docs/collector/)の詳細を学ぶ。
- 利用可能な [SDK 環境変数](/docs/languages/sdk-configuration/)を確認する。
