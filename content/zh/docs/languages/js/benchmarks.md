---
title: 基准测试
description: >-
  JavaScript SDK 中 span、指标、日志和 baggage 操作的吞吐量
weight: 101
default_lang_commit: f4f71705128ce00c0b22af5cd40f52462d11b449
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-js/benchmarks/data.js
---

OpenTelemetry JavaScript SDK 会对 [opentelemetry-js][] 仓库的每个提交运行基准测试。
这些测试不能替代端到端性能测试。

本页以图表形式展示基准测试[数据][]。
若要查看完整的仪表板，请访问 [JavaScript Benchmarks][]。

> [!TIP]
>
> 在下方的图表中，将鼠标悬停在某个点上可查看其值和对应的提交；点击该点可打开指向该提交的链接。

{{< benchmarks data_url="param:otel-benchmarks.data_url" >}}

<!-- prettier-ignore-start -->
[数据]: <{{% _param otel-benchmarks.data_url %}}>
[JavaScript Benchmarks]: https://open-telemetry.github.io/opentelemetry-js/benchmarks/
[opentelemetry-js]: https://github.com/open-telemetry/opentelemetry-js/
<!-- prettier-ignore-end -->
