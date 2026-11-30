---
title: Benchmarks
description: >-
  Vazão de operações de span, métrica, log e baggage no SDK JavaScript
weight: 101
default_lang_commit: f4f71705128ce00c0b22af5cd40f52462d11b449
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-js/benchmarks/data.js
---

O SDK JavaScript do OpenTelemetry executa testes de benchmark a cada commit no
repositório [opentelemetry-js][]. Esses testes não substituem os testes de
desempenho de ponta a ponta.

Esta página apresenta os [dados][] de benchmark em gráficos. Para ver o painel
completo, consulte [Benchmarks do JavaScript][].

> [!TIP]
>
> Em um gráfico abaixo, passe o cursor sobre um ponto para ver seu valor e o
> commit; clique nele para abrir um link para o commit.

{{< benchmarks data_url="param:otel-benchmarks.data_url" >}}

<!-- prettier-ignore-start -->
[dados]: <{{% _param otel-benchmarks.data_url %}}>
[Benchmarks do JavaScript]: https://open-telemetry.github.io/opentelemetry-js/benchmarks/
[opentelemetry-js]: https://github.com/open-telemetry/opentelemetry-js/
<!-- prettier-ignore-end -->
