---
title: Benchmarks
description: >-
  Vazão de operações de tracing, métricas, logging e baggage no SDK Python
weight: 190
default_lang_commit: f4f71705128ce00c0b22af5cd40f52462d11b449
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-python/benchmarks/data.js
---

O SDK Python do OpenTelemetry executa testes de _benchmark_ a cada _commit_ no
repositório [opentelemetry-python][]. Esses testes não substituem os testes de
desempenho _end-to-end_.

Esta página apresenta os [dados][] de benchmark em gráficos. Para ver o painel
completo, consulte [Benchmarks do Python][].

> [!TIP]
>
> Em um gráfico abaixo, passe o cursor sobre um ponto para ver seu valor e o
> commit; clique nele para abrir um link para o commit.

{{< benchmarks data_url="param:otel-benchmarks.data_url" >}}

<!-- prettier-ignore-start -->
[dados]: <{{% _param otel-benchmarks.data_url %}}>
[opentelemetry-python]: https://github.com/open-telemetry/opentelemetry-python/
[Benchmarks do Python]: https://open-telemetry.github.io/opentelemetry-python/benchmarks/
<!-- prettier-ignore-end -->
