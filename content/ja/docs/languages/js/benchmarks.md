---
title: ベンチマーク
description: >-
  JavaScript SDKにおけるスパン、メトリクス、ログ、バゲージ操作のスループット
weight: 101
default_lang_commit: f4f71705128ce00c0b22af5cd40f52462d11b449
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-js/benchmarks/data.js
---

OpenTelemetry JavaScript SDKは、[opentelemetry-js][]リポジトリへの各コミットでベンチマークテストを実行します。
これらのテストは、エンドツーエンドのパフォーマンステストの代替ではありません。

このページでは、ベンチマーク[データ][]をグラフ化しています。
完全なダッシュボードについては、[JavaScript Benchmarks][]を参照してください。

> [!TIP]
>
> 以下のグラフでは、点にカーソルを合わせると値とコミットが表示されます。
> 点をクリックすると、そのコミットへのリンクが開きます。

{{< benchmarks data_url="param:otel-benchmarks.data_url" >}}

<!-- prettier-ignore-start -->
[データ]: <{{% _param otel-benchmarks.data_url %}}>
[JavaScript Benchmarks]: https://open-telemetry.github.io/opentelemetry-js/benchmarks/
[opentelemetry-js]: https://github.com/open-telemetry/opentelemetry-js/
<!-- prettier-ignore-end -->
