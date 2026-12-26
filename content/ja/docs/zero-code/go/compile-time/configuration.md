---
title: 設定
description: otelc ツールと、計装されたアプリケーションが生成するテレメトリーを設定します。
weight: 20
default_lang_commit: 71b8637a64e56dee380bca7647bdf7aed07182e8
cSpell:ignore: nethttp
---

設定は2つのポイントで行います。
ビルド時には `otelc` ツールがアプリケーションをどのように計装するかを制御し、ランタイムには標準の OpenTelemetry 環境変数が計装されたアプリケーションの生成するテレメトリーを制御します。

## otelc コマンド {#the-otelc-command}

`otelc` は Go ツールチェーンをラップします。
サブコマンドは以下の通りです。

| コマンド        | 目的                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `otelc go …`    | 計装を適用して `go` コマンド（`go build`、`go install`、`go run`、`go test` など）を実行する        |
| `otelc setup`   | 計装用の環境をセットアップする                                                                      |
| `otelc pin`     | 現在のモジュールの計装パッケージをピン留めするために `otel.instrumentation.go` を生成または更新する |
| `otelc cleanup` | セットアップおよびビルドフェーズで作成されたすべてのアーティファクトを削除する                      |
| `otelc version` | ツールのバージョンを表示する                                                                        |

フラグはサブコマンドの前に指定します。

| フラグ                 | 環境変数              | 目的                                                                            |
| ---------------------- | --------------------- | ------------------------------------------------------------------------------- |
| `--rules <path>`       | `OTELC_RULES`         | カスタム計装ルールファイル、ディレクトリ、またはカンマ区切りリストを使用する    |
| `--debug`, `-d`        | `OTELC_DEBUG=1`       | ビルドのデバッグログを有効にする                                                |
| `--work-dir`, `-w`     | `OTELC_WORK_DIR`      | ビルド中に書き込まれる作業ファイルのディレクトリ                                |
| `--timeout <duration>` | `OTELC_BUILD_TIMEOUT` | `otelc go` の呼び出し全体（セットアップ、`go`、`toolexec`）の実行時間を制限する |

たとえば、カスタムルールファイルとデバッグ出力でビルドするには、以下を実行します。

```sh
otelc --rules my-rules.yaml --debug go build -o myapp .
```

> [!NOTE]
>
> `OTELC_RULES` は `--rules` およびその他すべてのルールソースよりも優先されます。
> `OTELC_RULES` が設定されている場合、`--rules`、`otel.instrumentation.go`、および自動マニフェスト検出は無視されます。

ビルドが一定時間を超えた場合に早期に失敗させるには（`otelc v1.3.0` で追加）、以下を実行します。

```sh
otelc --timeout 10m go build -o myapp .
```

> [!NOTE]
>
> `otelc go test` の場合、`--timeout` はセットアップを含む `otelc` の呼び出し全体の実行時間を制限します。
> テストバイナリの実行時間のみを制限する場合は、`go test -timeout` の使用を推奨します。

## 計装のピン留め（`otelc pin`） {#pinning-instrumentations-otelc-pin}

デフォルトでは、`otelc` はビルド時に [`opentelemetry-go-compile-contrib`](https://github.com/open-telemetry/opentelemetry-go-compile-contrib) マニフェストから適用可能な計装を検出します。
再現可能でソース管理されたビルドのために、モジュールディレクトリで `otelc pin` を実行します。

```sh
otelc pin
```

`otelc pin` はモジュールの依存関係に対して適用可能な計装パッケージを検出し、`go.mod` の隣に `otel.instrumentation.go`（またはエイリアス `otelc.tool.go`）を作成または更新して、`go mod tidy` を実行します。

```go
//go:build tools

package tools

import (
	_ "go.opentelemetry.io/otelc-contrib/instrumentation/go.opentelemetry.io/otel/init"
	_ "go.opentelemetry.io/otelc-contrib/instrumentation/net/http/otelchttp/client"
	_ "go.opentelemetry.io/otelc-contrib/instrumentation/net/http/otelchttp/server"
)
```

`otel.instrumentation.go` は `//go:build tools` で保護された標準の Go ブランクインポートを使用するため、計装は通常の Go モジュール依存関係と同様に `go.mod` と `go.sum` で追跡、ピン留め、監査、更新されます。
`otel.instrumentation.go` が存在する場合、`otelc` は宣言されたパッケージのルールのみを読み込み、自動検出をスキップします。

## ランタイム環境変数 {#runtime-environment-variables}

計装されたアプリケーションは、エクスポーター、リソース、サービス ID 用の標準 OpenTelemetry [SDK 環境変数](/docs/languages/sdk-configuration/)を尊重します。
たとえば、以下のような変数があります。

- `OTEL_SERVICE_NAME`: テレメトリーとともに報告されるサービス名
- `OTEL_EXPORTER_OTLP_ENDPOINT`: エクスポート先の OTLP エンドポイント
- `OTEL_RESOURCE_ATTRIBUTES`: 追加のリソース属性

さらに、以下の変数は注入された計装のうちどれをランタイムで有効にするかを制御します。

| 変数                                | 目的                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `OTEL_GO_ENABLED_INSTRUMENTATIONS`  | 有効にする計装のカンマ区切りリスト（例: `nethttp,grpc`）。設定すると、リストされた計装のみが有効になります。 |
| `OTEL_GO_DISABLED_INSTRUMENTATIONS` | 無効にする計装のカンマ区切りリスト。                                                                         |

## カスタム計装ルール {#custom-instrumentation-rules}

どのコードが計装されるかは、宣言的な YAML ルールによって駆動されます。
各ルールはターゲットパッケージを指定し、オプションでセレクターを使ってマッチを絞り込み、何を注入するかを宣言します。
たとえば、以下のルールは `(*sql.DB).Exec` の入口と出口でフック関数を呼び出します。

```yaml
instrument_sql_exec:
  target: database/sql
  where:
    func: Exec
    recv: '*DB'
  do:
    - inject_hooks:
        before: BeforeExec
        after: AfterExec
        path: github.com/example/sqlinstr
```

カスタムルールパスは `--rules`（または `OTELC_RULES`）でビルドに渡します。
Go パッケージはコードの隣にある `otelc.yml` または `*.otelc.yml` ファイルでルールを提供することもできます。
アプリケーションの `otel.instrumentation.go` でそのパッケージをブランクインポートすると、ルールが有効になります。
ルールは関数フック以外にも、構造体フィールドの注入、呼び出し箇所のラッピング、ファイル追加など複数の注入メカニズムをサポートしています。
完全なスキーマとルールタイプのリファレンスについては、リポジトリの[計装ルールドキュメント](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/blob/main/docs/rules.md)を参照してください。

### ソースディレクティブ（`//otelc:ignore`） {#source-directives-otelcignore}

Go のソースコードに直接アノテーションを付けることで、特定の関数、ファイル、または呼び出し箇所を計装から除外できます（`//` の後にスペースを**入れない**でください）。

- **関数を無視する**: 関数またはメソッド宣言の直前に `//otelc:ignore` を配置します。
- **ファイルを無視する**: `package` 句の前の先頭コメントブロックに `//otelc:ignore` を配置します。
  そのファイル内の特定の関数を関数ルールに再度オプトインするには、その関数の上に `//otelc:instrument` を配置します。
- **呼び出し箇所を無視する**: 単一の呼び出し文（`db, err := sql.Open(...)` など）の直前に `//otelc:ignore` を配置します。
  アノテーションを付けた文では、`return`、`break`、`continue` を使用したり、その文を含むブロックの外にジャンプしたりしてはなりません。
  たとえば、`return db.Query(...)` ではビルドに失敗します。
  呼び出し結果を先に変数に代入してください。
