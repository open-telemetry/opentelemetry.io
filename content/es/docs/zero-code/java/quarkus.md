---
title: Instrumentación de Quarkus
linkTitle: Quarkus
default_lang_commit: 6bf06ddb9fc057dd6e8092f26d988ffe7b1af5ed
---

[Quarkus](https://quarkus.io/) es un framework de código abierto diseñado para
ayudar a los desarrolladores de software a crear aplicaciones nativas de la nube
eficientes, tanto con la JVM como con aplicaciones de imagen nativa de Quarkus.

Quarkus usa extensiones para ofrecer soporte optimizado a una amplia variedad de
bibliotecas. La
[extensión de OpenTelemetry para Quarkus](https://quarkus.io/guides/opentelemetry)
proporciona:

- Instrumentación lista para usar
- Autoconfiguración del SDK de OpenTelemetry, compatible con casi todas las
  propiedades del sistema definidas para el
  [SDK de OpenTelemetry](/docs/languages/java/configuration/)
- Un _exporter_ OTLP basado en [Vert.x](https://vertx.io/)
- Las mismas instrumentaciones se pueden usar con aplicaciones de imagen nativa,
  que no son compatibles con el agente Java de OpenTelemetry.

> [!NOTE]
>
> Quarkus mantiene y da soporte a la instrumentación de OpenTelemetry para
> Quarkus. Para más detalles, consulta el
> [soporte de la comunidad de Quarkus](https://quarkus.io/support/).

Quarkus también se puede instrumentar con el
[agente Java de OpenTelemetry](../agent/) si no estás ejecutando una aplicación
de imagen nativa.

## Primeros pasos {#getting-started}

Para habilitar OpenTelemetry en tu aplicación Quarkus, agrega a tu proyecto la
dependencia de la extensión `quarkus-opentelemetry`.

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

Solo la señal de **trazas** está habilitada por defecto. Para habilitar
**métricas** y **logs**, agrega la siguiente configuración a tu archivo
`application.properties`:

```properties
quarkus.otel.metrics.enabled=true
quarkus.otel.logs.enabled=true
```

Quarkus admite los logs de OpenTelemetry a partir de la versión 3.16.0+.

Para más detalles sobre estas y otras opciones de configuración, consulta la
[referencia de configuración de OpenTelemetry](https://quarkus.io/guides/opentelemetry#configuration-reference).

## Más información {#learn-more}

- [Usar OpenTelemetry](https://quarkus.io/guides/opentelemetry), una referencia
  general que cubre todas las opciones de
  [configuración](https://quarkus.io/guides/opentelemetry#configuration-reference)
- Guías específicas para cada señal:
  - [Trazas](https://quarkus.io/guides/opentelemetry-tracing)
  - [Métricas](https://quarkus.io/guides/opentelemetry-metrics)
  - [Logs](https://quarkus.io/guides/opentelemetry-logging)
