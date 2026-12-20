---
title: Extender las instrumentaciones con la API
linkTitle: Extender con la API
description:
  Usa la API de OpenTelemetry junto con el agente de Java para extender la
  telemetría generada automáticamente con spans y métricas personalizadas
weight: 21
default_lang_commit: 4b5381a2e9f129651ab8658357ab846bd4c965f2
---

## Introducción {#introduction}

Además de la instrumentación lista para usar, puedes extender el agente de Java
con instrumentación manual personalizada mediante la API de OpenTelemetry. Esto
te permite crear [spans](/docs/concepts/signals/traces/#spans) y
[métricas](/docs/concepts/signals/metrics) para tu propio código sin hacer
demasiados cambios en él.

## Dependencias {#dependencies}

Añade una dependencia de la librería `opentelemetry-api`.

### Maven {#maven}

```xml
<dependencies>
  <dependency>
    <groupId>io.opentelemetry</groupId>
    <artifactId>opentelemetry-api</artifactId>
    <version>{{% param vers.otel %}}</version>
  </dependency>
</dependencies>
```

### Gradle {#gradle}

```groovy
dependencies {
    implementation('io.opentelemetry:opentelemetry-api:{{% param vers.otel %}}')
}
```

## OpenTelemetry {#opentelemetry}

El agente de Java es un caso especial en el que el propio agente establece
`GlobalOpenTelemetry`. Basta con llamar a `GlobalOpenTelemetry.getOrNoop()` para
acceder a la instancia de `OpenTelemetry`.

## Span {#span}

> [!NOTE]
>
> Para los casos de uso más comunes, usa la anotación `@WithSpan` en lugar de la
> instrumentación manual. Consulta [Anotaciones](../annotations) para más
> información.

```java
import io.opentelemetry.api.GlobalOpenTelemetry;
import io.opentelemetry.api.trace.Tracer;

Tracer tracer = GlobalOpenTelemetry.getTracer("application");
```

Usa el `Tracer` para crear un span como se explica en la sección
[Span](/docs/languages/java/api/#span).

Puedes encontrar un ejemplo completo en el [repositorio de ejemplos][].

## Meter {#meter}

```java
import io.opentelemetry.api.GlobalOpenTelemetry;
import io.opentelemetry.api.metrics.Meter;

Meter meter = GlobalOpenTelemetry.getMeter("application");
```

Usa el `Meter` para crear un contador, un _gauge_ o un histograma como se
explica en la sección [Meter](/docs/languages/java/api/#meter).

Puedes encontrar un ejemplo completo en el [repositorio de ejemplos][].

[repositorio de ejemplos]:
  https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/javaagent
