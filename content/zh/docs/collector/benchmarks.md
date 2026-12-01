---
title: 基准测试
description: >-
  Collector 在每秒 1 万条日志、指标和追踪数据负载下的 CPU 和内存使用情况
weight: 99
default_lang_commit: 06bcb558c71da67124b77dfd7ddf1de659cb2da7
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/data.js
---

OpenTelemetry Collector 会在每次提交到 [opentelemetry-collector-contrib][] 仓库时运行负载测试。这些负载测试会使用不同的配置选项运行 Collector 的可执行文件，并通过 Collector 发送流量。有关测试环境的更多信息，请参阅 [Testbed][]。

本页展示了基准测试[数据][]的一部分。若要查看完整的仪表板，请访问 [Collector Benchmarks][]。

> [!TIP]
>
> 在下方的图表中，将鼠标悬停在某个点上可查看其值和对应的提交；点击该点可打开指向该提交的链接。

{{< benchmarks data_url="param:otel-benchmarks.data_url" filter="10kDPS,10kSPS" group_separator="/" series_separator=" - " >}}

<!-- prettier-ignore-start -->
[Collector Benchmarks]: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/
[opentelemetry-collector-contrib]: https://github.com/open-telemetry/opentelemetry-collector-contrib/
[数据]: <{{% _param otel-benchmarks.data_url %}}>
[Testbed]: https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/testbed#opentelemetry-collector-testbed
<!-- prettier-ignore-end -->
