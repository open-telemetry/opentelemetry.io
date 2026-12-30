---
title: Go コンパイル時計装
linkTitle: コンパイル時
description: ビルド時にコードを変更せずに Go アプリケーションを計装します。
weight: 20
default_lang_commit: 7082e29308d8a9a44d63afe1b54e3fd457968b21
cSpell:ignore: sirupsen uber
---

Go のコンパイル時計装は、ビルド中にアプリケーションを自動的に計装し、ソースコードを変更することなく、多くの人気のあるライブラリやフレームワークからテレメトリーをキャプチャします。
Go のビルドプロセスにフックし、アプリケーションのコンパイル時に計装を注入する仕組みのため、生成されるバイナリにはランタイムエージェントを必要とせずに計装コードが含まれます。

> [!NOTE]
>
> `otelc` コンパイラーツールチェーンは v1.0.0 時点で安定しており、本番環境で使用できます。
> 一方、`opentelemetry-go-compile-contrib` は現在実験的です。
> 開発状況を確認したり、開発に参加したりするには、コンパイラーツールチェーンについては [opentelemetry-go-compile-instrumentation リポジトリ](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation)を、計装パッケージについては [opentelemetry-go-compile-contrib リポジトリ](https://github.com/open-telemetry/opentelemetry-go-compile-contrib)をご覧ください。

## アーキテクチャとリポジトリ {#architecture-and-repositories}

コンパイル時計装は2つのリポジトリに分かれています。

- [**opentelemetry-go-compile-instrumentation**](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation)
  （`otelc`）：`otelc` CLI、`-toolexec` によるビルドプロセスへの統合、ルールエンジン、フックインターフェイス（`pkg/hook`）を含む、コンパイラーによる計装の中核を担うツールチェーンを提供します。
- [**opentelemetry-go-compile-contrib**](https://github.com/open-telemetry/opentelemetry-go-compile-contrib)
  （`otelc-contrib`）：コンパイル時計装パッケージ（`instrumentation/...`）と、それらを支えるランタイムヘルパーパッケージをホストします。

> [!IMPORTANT]
>
> `opentelemetry-go-compile-contrib` は一般に `otelc >= v1.2.0` を必要とします。
> goroutine ローカルストレージ（GLS）に依存する計装、具体的には `go.opentelemetry.io/otel/sdk/trace`、`go.opentelemetry.io/otel/trace`、およびログ相関パッケージ（`log`、`log/slog`、`github.com/sirupsen/logrus`、`go.uber.org/zap`）は `otelc >= v1.3.0` を必要とします。

## 仕組み {#how-it-works}

`otelc` ツールは通常の `go build` 呼び出しをラップします。
ビルド中に以下の処理を行います。

1. Go ツールチェーンの `-toolexec` メカニズムを使用して、各パッケージのコンパイルをインターセプトします。
2. テレメトリーフックを配置すべき場所を記述した計装ルールのセットに対して、パッケージと関数をマッチングします。
3. マッチした関数に軽量なフックポイントを注入し、OpenTelemetry の計装コードとリンクします。

計装はコンパイル時にバイナリに組み込まれるため、自分が制御できないサードパーティの依存関係もカバーでき、ランタイムのアタッチや起動ステップが不要です。

## 使用するタイミング {#when-to-use-it}

コンパイル時計装は、Go 向けの[ゼロコード](/docs/concepts/instrumentation/zero-code/)オプションの1つです。
[Auto SDK](/docs/zero-code/go/autosdk/) を補完するものであり、eBPF ベースの計装は [OBI](/docs/zero-code/obi/) から利用できます。
コンパイル時計装は、ビルドパイプラインは変更できてもソースコードは変更できない場合、サードパーティライブラリ内部の計装が必要な場合、または特権エージェントをアプリケーションと一緒に実行できない場合に適しています。
