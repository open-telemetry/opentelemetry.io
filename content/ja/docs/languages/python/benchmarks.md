---
title: ベンチマーク
description: >-
  Python SDKにおけるトレース、メトリクス、ログ、バゲージ操作のスループット
weight: 190
default_lang_commit: f4f71705128ce00c0b22af5cd40f52462d11b449
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-python/benchmarks/data.js
---

OpenTelemetry Python SDK は、[opentelemetry-python][] リポジトリへのコミットごとにベンチマークテストを実行しています。
これらのテストはエンドツーエンドのパフォーマンステストの代替ではありません。

このページでは、ベンチマーク[データ][]をグラフ化しています。
完全なダッシュボードについては、[Python Benchmarks][]を参照してください。

> [!TIP]
>
> 以下のグラフでは、点にカーソルを合わせると値とコミットが表示されます。
> 点をクリックすると、そのコミットへのリンクが開きます。

{{< benchmarks data_url="param:otel-benchmarks.data_url" >}}

<!-- prettier-ignore-start -->
[データ]: <{{% _param otel-benchmarks.data_url %}}>
[opentelemetry-python]: https://github.com/open-telemetry/opentelemetry-python/
[Python Benchmarks]: https://open-telemetry.github.io/opentelemetry-python/benchmarks/
<!-- prettier-ignore-end -->
