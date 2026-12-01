---
title: ベンチマーク
description: >-
  1秒あたり1万件のログ、メトリクス、トレースの負荷時におけるCollectorのCPUとメモリの使用量
weight: 99
default_lang_commit: 06bcb558c71da67124b77dfd7ddf1de659cb2da7
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/data.js
---

OpenTelemetry Collectorは、[opentelemetry-collector-contrib][]リポジトリへのすべてのコミットで負荷テストを実行しています。
これらの負荷テストでは、テストごとにさまざまな設定オプションでコレクターのバイナリを実行し、コレクターを通じてトラフィックを送信します。
テスト環境に関する追加情報は、[Testbed][]を参照してください。

このページでは、ベンチマーク[データ][]の一部をグラフ化しています。
すべての結果については、[Collector Benchmarks][]を参照してください。

> [!TIP]
>
> 以下のグラフでは、点にカーソルを合わせると値とコミットが表示されます。
> 点をクリックすると、そのコミットへのリンクが開きます。

{{< benchmarks data_url="param:otel-benchmarks.data_url" filter="10kDPS,10kSPS" group_separator="/" series_separator=" - " >}}

<!-- prettier-ignore-start -->
[Collector Benchmarks]: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/
[opentelemetry-collector-contrib]: https://github.com/open-telemetry/opentelemetry-collector-contrib/
[データ]: <{{% _param otel-benchmarks.data_url %}}>
[Testbed]: https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/testbed#opentelemetry-collector-testbed
<!-- prettier-ignore-end -->
