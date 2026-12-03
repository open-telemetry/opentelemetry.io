---
title: OpenTelemetry .NET 自動計装のメトリクスシグナルサポート
linkTitle: .NET 自動計装メトリクス
date: 2022-07-07
author: OpenTelemetry .NET Automatic Instrumentation Team
default_lang_commit: 9cbfc975ad96803e66c7e29553441819c255cd38
---

[OpenTelemetry .NET 自動計装](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation)の
[0.2.0-beta.1 リリース](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/releases/tag/v0.2.0-beta.1)を発表できることを嬉しく思います。
このリリースでは、メトリクスシグナルのサポートが追加されました！

以下のソースからメトリクスを簡単にエクスポートできるようになりました。

- .NET ランタイム
- ASP.NET Core
- ASP.NET Framework
- HTTP クライアント（`System.Net.Http.HttpClient` および `System.Net.HttpWebRequest`）
- [`System.Diagnostics.Metrics`](https://docs.microsoft.com/dotnet/core/diagnostics/metrics-instrumentation) を使って作成されたメジャメント

今後数か月のうちに、以下のサポートを予定しています。

- 追加の[計装ライブラリ](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v0.2.0-beta.1/docs/config.md#instrumentations)
- ログシグナル

ぜひフィードバックをお寄せください（ご希望の方法をお使いください）。

- [GitHub イシューを作成する](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/new)
- [Slack](https://cloud-native.slack.com/archives/C01NR1YLSE7) でご連絡ください。
  初めての方は [CNCF Slack アカウントを作成](https://slack.cncf.io/)できます。
