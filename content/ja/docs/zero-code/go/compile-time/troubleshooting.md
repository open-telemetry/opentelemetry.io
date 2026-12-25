---
title: トラブルシューティング
description: Go コンパイル時計装の問題を診断します。
weight: 50
default_lang_commit: 7082e29308d8a9a44d63afe1b54e3fd457968b21
---

## デバッグログの有効化 {#enable-debug-logging}

ビルド中にツールが何を行っているかを確認するには、デバッグモードを有効にします。

```sh
otelc --debug go build -o myapp .
```

`debug.log` ファイルを含むデバッグ出力は、ツールの作業ディレクトリ（デフォルトではモジュール内の `.otelc-build` ディレクトリ）に書き込まれます。
どのルールがマッチし、どの計装が注入されたかを確認するために、このファイルを調べてください。

## テレメトリーが生成されない {#no-telemetry-is-produced}

1. バイナリが通常の `go build` ではなく `otelc` を通してビルドされたことを確認してください。
2. アプリケーションが実際に[サポートされているライブラリ](../supported-libraries)を使用していること、
   そして依存しているバージョンが計装ルールで宣言されたサポート範囲内であることを確認してください。
3. `otelc` のバージョンが要件を満たしていることを確認してください。
   `opentelemetry-go-compile-contrib` には一般に `otelc >= v1.2.0` が必要であり、
   GLS 依存の計装（`go.opentelemetry.io/otel/sdk/trace`、`go.opentelemetry.io/otel/trace`、およびログ相関パッケージ）には `otelc >= v1.3.0` が必要です。
4. `otel.instrumentation.go`（`otelc pin` またはマニュアルで生成）を使用している場合、
   必要な計装パッケージがインポートされていることと、`go mod tidy` が実行済みであることを確認してください。
   `otel.instrumentation.go` が存在する場合、`otelc` は宣言されたパッケージのみを読み込み、自動マニフェスト検出をスキップします。
5. エクスポーターの設定を確認してください。
   `OTEL_EXPORTER_OTLP_ENDPOINT` が未設定または誤っている場合、テレメトリーの送信先がありません。
   エクスポートエラーを表示するには `OTEL_LOG_LEVEL=debug` を設定してください。
6. `OTEL_GO_ENABLED_INSTRUMENTATIONS` または `OTEL_GO_DISABLED_INSTRUMENTATIONS` によって計装が無効化されていないことを確認してください。

## ビルドアーティファクトのクリーンアップ {#clean-up-build-artifacts}

ビルドが予期しない動作をする場合、以前のセットアップおよびビルドフェーズで作成されたアーティファクトを削除し、クリーンな状態からリビルドしてください。

```sh
otelc cleanup
```

## 詳細なトラブルシューティングガイド {#detailed-troubleshooting-guides}

より深い診断については、各リポジトリの上流トラブルシューティングガイドを参照してください。

- [ツールチェーンのトラブルシューティング（`otelc`）](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/blob/main/docs/troubleshooting.md)：
  `-toolexec` ビルドの失敗、ルールマッチングの診断、計装の差分、およびビルドキャッシュの問題
- [計装のトラブルシューティング（`otelc-contrib`）](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/blob/main/docs/troubleshooting.md)：
  ランタイム選択、ラッパーライブラリとの重複スパン、およびフックまたは GLS の制限

## ヘルプの入手 {#getting-help}

- ツールチェーンの問題（`-toolexec`、ルールマッチング、ビルドキャッシュ）：
  [otelc GitHub issues](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/issues)
  および
  [otelc GitHub discussions](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/discussions)
- 計装フックとランタイムの問題：
  [otelc-contrib GitHub issues](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/issues)
  および
  [otelc-contrib GitHub discussions](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/discussions)
- リアルタイムチャット：
  CNCF Slack の
  [#otel-go-compile-instrumentation](https://cloud-native.slack.com/archives/C088D8GSSSF)
  チャンネル
