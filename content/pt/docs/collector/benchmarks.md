---
title: Benchmarks
description: >-
  Uso de CPU e memória do Collector sob cargas de 10 mil logs, métricas e traces
  por segundo
weight: 99
default_lang_commit: 06bcb558c71da67124b77dfd7ddf1de659cb2da7
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/data.js
---

O OpenTelemetry Collector executa testes de carga a cada commit no repositório
[opentelemetry-collector-contrib][]. Esses testes de carga executam o binário do
Collector com várias opções de configuração por teste e enviam tráfego através
do collector. Mais detalhes sobre o ambiente de testes estão disponíveis no
[Testbed][].

Esta página apresenta um subconjunto dos [dados][] de benchmark. Para ver o
painel completo, consulte [Benchmarks do Collector][].

> [!TIP]
>
> Em um gráfico abaixo, passe o cursor sobre um ponto para ver seu valor e o
> commit; clique nele para abrir um link para o commit.

{{< benchmarks data_url="param:otel-benchmarks.data_url" filter="10kDPS,10kSPS" group_separator="/" series_separator=" - " >}}

<!-- prettier-ignore-start -->
[Benchmarks do Collector]: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/
[opentelemetry-collector-contrib]: https://github.com/open-telemetry/opentelemetry-collector-contrib/
[dados]: <{{% _param otel-benchmarks.data_url %}}>
[Testbed]: https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/testbed#opentelemetry-collector-testbed
<!-- prettier-ignore-end -->
