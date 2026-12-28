---
title: Go ゼロコード計装
linkTitle: Go
weight: 16
default_lang_commit: f73e978990fab2417d9ee6a232d9333cc536b62d
---

Go のゼロコード計装は、コードを変更することなく、あらゆる Go アプリケーションを計装し、多くの人気のあるライブラリやフレームワークからテレメトリーデータをキャプチャする方法を提供します。
OpenTelemetry は2つのアプローチを提供しています。

- [OpenTelemetry eBPF Instrumentation (OBI)](/docs/zero-code/obi/) は、eBPF を使用して、ビルドを変更することなく、実行中の Go アプリケーションに外部からアタッチします。
- [Go コンパイル時計装](compile-time/)（`otelc`）は、ビルド時にアプリケーションバイナリに計装を注入します。

どちらが環境に適しているかについては、[自動計装の選択](choosing-auto-instrumentation/)を参照してください。

> [!NOTE]
>
> 以前の
> [OpenTelemetry Go Automatic Instrumentation](https://github.com/open-telemetry/opentelemetry-go-instrumentation)
> プロジェクトは OBI に統合され、メンテナンスされなくなりました。
> 使用している場合は、その[移行ガイド](https://github.com/open-telemetry/opentelemetry-go-instrumentation/blob/main/MIGRATION.md)に従って OBI に移行してください。
