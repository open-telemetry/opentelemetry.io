---
title: Zero-code Instrumentation
redirects: [{ from: 'net/*', to: 'dotnet/:splat' }]
weight: 265
---

OpenTelemetry [zero-code instrumentation][] is supported for the languages
listed below in the section index.

For Linux hosts, the [OpenTelemetry Injector](injector/) can load language
instrumentation into applications at process startup. It supports per-process
configuration and system-wide deployment through Linux packages.

If you are using Kubernetes, you can use the [OpenTelemetry Operator for
Kubernetes][otel-op] to [inject zero-code instrumentation][] for .NET, Java,
Node.js, Python, or Go into your application.

[inject zero-code instrumentation]:
  /docs/platforms/kubernetes/operator/automatic/
[zero-code instrumentation]: /docs/concepts/instrumentation/zero-code/
[otel-op]: /docs/platforms/kubernetes/operator/
