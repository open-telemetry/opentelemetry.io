---
title: OpenTelemetry Injector
linkTitle: Injector
description:
  Load zero-code instrumentation into Linux applications with the OpenTelemetry
  Injector.
weight: 60
cSpell:ignore: glibc libotelinject musl PYTHONPATH RUBYOPT
---

The OpenTelemetry Injector loads [zero-code instrumentation][] into Linux-based
applications without source code changes.

For a host-wide deployment, the [OpenTelemetry Packaging][] project provides
linux packages for the injector and language instrumentation, including
configuration that connects them. These packages automatically configure the
instrumentation. See [Choose a deployment method](#choose-a-deployment-method)
for more installation options.

Once the injector loads the instrumentation, the telemetry can be exported to an
[OpenTelemetry Collector][] or another OTLP endpoint. The injector itself is a
shared library, `libotelinject.so`, not a background service, SDK, or telemetry
exporter. The injector does not bundle language instrumentation; the language
packages provide that separately.

## Choose a deployment method

- **Instrument a Linux host:** Use the [OpenTelemetry Packaging][] project's
  system packages to install the injector and language instrumentation. See
  [System-wide installation](getting-started/#system-wide-installation).
- **Try the injector manually with one application:** Follow
  [Getting started](getting-started/) to load the injector using `LD_PRELOAD`
  for one application and its child processes, without installing system
  packages.

## How it works

1. The Linux dynamic linker loads the injector through `LD_PRELOAD`. On
   glibc-based systems, it can also load it through `/etc/ld.so.preload`.
2. Before the application's entry point runs, the injector reads the
   configuration (default is `/etc/opentelemetry/injector/injector.conf`) and
   determines whether to instrument the process.
3. The injector updates the process environment to load the configured
   instrumentation and supply OpenTelemetry configuration, resource attributes,
   etc.
4. The language runtime loads the instrumentation. The instrumentation, not the
   injector, generates and exports telemetry.

The injector runs at process startup. It does not attach to running processes or
reload their configuration. You must restart applications after changing
configuration.

## Supported environments

The injector supports dynamically linked Linux ELF executables on x86-64 and
ARM64, with glibc or musl. It does not support Windows, macOS, or statically
linked executables. The instrumentation you load has its own runtime, operating
system, and architecture requirements.

| Runtime | Injection mechanism                                              | Instrumentation documentation     |
| ------- | ---------------------------------------------------------------- | --------------------------------- |
| Java    | Adds `-javaagent` to `JAVA_TOOL_OPTIONS`                         | [Java](/docs/zero-code/java/)     |
| Node.js | Adds `--require` to `NODE_OPTIONS`                               | [Node.js](/docs/zero-code/js/)    |
| .NET    | Sets profiler and startup-hook environment variables             | [.NET](/docs/zero-code/dotnet/)   |
| Python  | Prepends the instrumentation directory to `PYTHONPATH`           | [Python](/docs/zero-code/python/) |
| Ruby    | Adds a bootstrap script to `RUBYOPT` and configures the gem path | [Ruby instrumentation][]          |

Supported libraries and telemetry signals depend on the language
instrumentation.

## Next steps

- [Get started with the injector](getting-started/).
- [Configure injection and telemetry](configuration/).
- [Troubleshoot injection](troubleshooting/).

For implementation details, see the [injector source][] and [design document][].

[zero-code instrumentation]: /docs/concepts/instrumentation/zero-code/
[OpenTelemetry Collector]: /docs/collector/
[Ruby instrumentation]: https://github.com/open-telemetry/opentelemetry-ruby
[OpenTelemetry Packaging]:
  https://github.com/open-telemetry/opentelemetry-packaging
[injector source]: https://github.com/open-telemetry/opentelemetry-injector
[design document]:
  https://github.com/open-telemetry/opentelemetry-injector/blob/main/DESIGN.md
