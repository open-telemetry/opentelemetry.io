---
title: OpenTelemetry Injector
linkTitle: Injector
description:
  Load zero-code instrumentation into Linux applications with the OpenTelemetry
  Injector.
weight: 60
cSpell:ignore: glibc libotelinject musl PYTHONPATH RUBYOPT
---

The OpenTelemetry Injector can instrument Linux applications without changing
their source code. You can try it with one application or install it system-wide
to instrument applications without changing each service's start command.

The injector ships no instrumentation. Install the [zero-code instrumentation][]
for your language, tell the injector where to find it, and configure where to
send telemetry. When an application starts, the injector sets environment
variables that load that instrumentation. The instrumentation then collects and
exports telemetry to an [OpenTelemetry Collector][] or another compatible
endpoint.

The injector itself is a shared library, `libotelinject.so`, not a background
service, SDK, or telemetry exporter.

## How it works

1. The Linux dynamic linker loads the injector through `LD_PRELOAD` or, on
   glibc-based systems, `/etc/ld.so.preload`.
2. Before the application's entry point runs, the injector reads its
   configuration and checks whether the process is included or excluded.
3. It updates the process environment to load the configured instrumentation and
   supply OpenTelemetry configuration and resource attributes.
4. The language runtime loads the instrumentation. The instrumentation, not the
   injector, generates and exports telemetry.

The injector runs at process startup. It does not attach to running processes or
reload their configuration. Restart applications after changing configuration.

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

These mechanisms do not guarantee support for every application or library. The
language instrumentation determines supported libraries and telemetry signals.
For example, a Python path must contain an appropriate bootstrap module, not
just an arbitrary directory of Python packages.

## Choose a deployment method

- **Try a single application:** Follow [Getting started](getting-started/) to
  load the injector using `LD_PRELOAD` for one application and its child
  processes.
- **Instrument a Linux host:** The [OpenTelemetry Packaging][] project provides
  the injector and language instrumentation as system packages. See
  [System-wide installation](getting-started/#system-wide-installation).
- **COMING SOON:** Kubernetes Support via the
  [OpenTelemetry Operator](/docs/platforms/kubernetes/operator/automatic/)

## Version scope

<!--
Maintenance: addresses opentelemetry-injector#414. Behavior was checked against
injector v0.12.1 (1f1acf9285adbdb665e078d5933adb9ffc457d4a), including src/root.zig,
config.zig, runtime modules, resource_attributes.zig, process-filter tests, and
integration tests. Packaging paths and activation were checked against
opentelemetry-packaging 97ddf8ad79db0f803f27d0288dbe2cb78f43bae5.
When updating the version, recheck default_env.conf overwrite behavior and the
unreleased Node.js detection, conf.d symlink, and disable-list wildcard fixes.
-->

These pages describe injector **v0.12.1**. System packages and language
instrumentation have separate release cycles; check which injector version your
package includes. For newer versions, consult the [injector release notes][].

In v0.12.1, Node.js injection is not restricted to processes identified as
Node.js, configuration drop-in symlinks are ignored, and `*` must be the entire
`auto_instrumentation_disabled` value to disable every runtime. Changes to these
behaviors on the development branch are not part of v0.12.1.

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
[injector release notes]:
  https://github.com/open-telemetry/opentelemetry-injector/releases
[injector source]:
  https://github.com/open-telemetry/opentelemetry-injector/tree/v0.12.1
[design document]:
  https://github.com/open-telemetry/opentelemetry-injector/blob/v0.12.1/DESIGN.md
