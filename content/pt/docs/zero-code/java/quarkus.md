---
title: Instrumentação do Quarkus
linkTitle: Quarkus
default_lang_commit: 6bf06ddb9fc057dd6e8092f26d988ffe7b1af5ed
---

[Quarkus](https://quarkus.io/) é um framework de código aberto projetado para
ajudar desenvolvedores de software a criar aplicações cloud native eficientes,
tanto com aplicações JVM quanto com aplicações de imagem nativa do Quarkus.

O Quarkus usa extensões para fornecer suporte otimizado a uma ampla variedade de
bibliotecas. A
[extensão OpenTelemetry do Quarkus](https://quarkus.io/guides/opentelemetry)
fornece:

- Instrumentação pronta para uso
- Autoconfiguração do SDK do OpenTelemetry, com suporte a quase todas as
  propriedades do sistema definidas para o
  [SDK do OpenTelemetry](/docs/languages/java/configuration/)
- Exporter OTLP baseado em [Vert.x](https://vertx.io/)
- As mesmas instrumentações podem ser usadas com aplicações de imagem nativa,
  que não são suportadas pelo agente Java do OpenTelemetry.

> [!NOTE]
>
> A instrumentação OpenTelemetry do Quarkus é mantida e suportada pelo Quarkus.
> Para mais detalhes, consulte o
> [suporte da comunidade Quarkus](https://quarkus.io/support/).

O Quarkus também pode ser instrumentado com o
[agente Java do OpenTelemetry](../agent/) se você não estiver executando uma
aplicação de imagem nativa.

## Primeiros passos {#getting-started}

Para habilitar o OpenTelemetry na sua aplicação Quarkus, adicione a dependência
da extensão `quarkus-opentelemetry` ao seu projeto.

{{< tabpane text=true >}} {{% tab header="Maven (`pom.xml`)" lang=Maven %}}

```xml
<dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-opentelemetry</artifactId>
</dependency>
```

{{% /tab %}} {{% tab header="Gradle (`build.gradle`)" lang=Gradle %}}

```kotlin
implementation("io.quarkus:quarkus-opentelemetry")
```

{{% /tab %}} {{< /tabpane>}}

Apenas o sinal de **rastreamento** é habilitado por padrão. Para habilitar
**métricas** e **logs**, adicione a seguinte configuração ao seu arquivo
`application.properties`:

```properties
quarkus.otel.metrics.enabled=true
quarkus.otel.logs.enabled=true
```

O registro de logs do OpenTelemetry é suportado pelo Quarkus 3.16.0+.

Para mais detalhes sobre estas e outras opções de configuração, consulte a
[referência de configuração do OpenTelemetry](https://quarkus.io/guides/opentelemetry#configuration-reference).

## Saiba mais {#learn-more}

- [Usando o OpenTelemetry](https://quarkus.io/guides/opentelemetry), uma
  referência geral que abrange todas as opções de
  [configuração](https://quarkus.io/guides/opentelemetry#configuration-reference)
- Guias específicos por sinal para
  - [Rastreamento](https://quarkus.io/guides/opentelemetry-tracing)
  - [Métricas](https://quarkus.io/guides/opentelemetry-metrics)
  - [Logs](https://quarkus.io/guides/opentelemetry-logging)
