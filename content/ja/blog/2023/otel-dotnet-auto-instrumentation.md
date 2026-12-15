---
title: OpenTelemetry .NET 自動計装がバージョン 1.0.0 に到達
linkTitle: .NET 自動計装 v1.0.0
date: 2023-09-14
author: '[Fabrizio Ferri-Benedetti](https://github.com/theletterf/) (Splunk)'
default_lang_commit: 278bd75aba8ae870d3eabaf3707eda7ea850151a
cSpell:ignore: Benedetti Fabrizio Ferri
---

OpenTelemetry .NET SIG は、OpenTelemetry .NET 自動計装の[最初の安定版リリース](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/releases/tag/v1.0.0)を発表できることをうれしく思います。

OpenTelemetry .NET 自動計装を使用すると、ソースコードを変更することなく、.NET アプリケーションやサービスからトレース、メトリクス、ログをオブザーバビリティバックエンドに送信できます。
IIS 上にデプロイされた ASP.NET アプリケーションや、.NET アプリケーションを実行している Windows サービスも対象に含まれます。

.NET の自動計装には、テレメトリーの収集のデプロイと設定を簡素化するインストーラースクリプトと NuGet パッケージが含まれています。
自動計装は手動計装と完全に互換性があるため、カスタムのスパンやメトリクスを送信する必要がある場合にも対応できます。

使い始めるには、[ドキュメントを読む](/docs/zero-code/dotnet)か、OpenTelemetry .NET 自動計装がカバーするさまざまな計装シナリオのデモンストレーションとして[サンプル](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/tree/8b0d32d5fc7b809a264ea1d70b69c8d3c32fb297/examples?from_branch=main)をご覧ください。

フィードバックを歓迎します。

- [GitHub イシューを送信する](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/new)。
- [Slack](https://cloud-native.slack.com/archives/C01NR1YLSE7) でご連絡ください。
  初めての方は、[CNCF Slack アカウントを作成](https://slack.cncf.io/)できます。
