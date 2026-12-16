---
title: Troubleshoot the OpenTelemetry Injector
linkTitle: Troubleshooting
description:
  Diagnose library loading, instrumentation startup, and telemetry export
  separately.
weight: 30
cSpell:ignore: CORECLR glibc libotelinject musl
---

Start with the application's standard error output. Check whether the injector
loaded, whether the language agent started, and whether the agent exported
telemetry. These are separate steps: a running injector does not mean an agent
is sending data.

## Enable injector logging

Set `OTEL_INJECTOR_LOG_LEVEL=info` in the application's launch environment and
restart it to see why runtime eligibility checks skipped injection. For example,
after completing [Getting started](../getting-started/):

```sh
LD_PRELOAD="$PWD/libotelinject.so${LD_PRELOAD:+:$LD_PRELOAD}" \
OTEL_INJECTOR_CONFIG_FILE="$PWD/injector.conf" \
OTEL_INJECTOR_CONFIG_DIR="$PWD/conf.d" \
OTEL_INJECTOR_LOG_LEVEL=info \
java -jar /path/to/application.jar
```

The supported levels are `debug`, `info`, `warn`, `error`, and `none`,
case-insensitively. The default is `error`. Messages go to standard error and
include the `[otel-injector]` prefix and process ID. The injector has no
separate log file or background service.

If `info` does not explain the problem, use `debug` temporarily for
configuration loading, process filters, and runtime detection details. Debug
logs can include environment variable values, paths, and command-line arguments.
Review and redact logs before sharing them. Injector logging is separate from
the language agent's logging; `OTEL_LOG_LEVEL` does not control injector
messages.

## The injector does not appear to run

Check the following:

- The process was restarted after enabling injection.
- The library matches the process CPU architecture and is accessible to its
  user.
- The executable is dynamically linked and runs on a supported Linux/libc
  combination. A statically linked executable cannot use this injection
  mechanism.
- The service manager or container runtime actually passes `LD_PRELOAD` to the
  application. An environment variable in your interactive shell does not
  necessarily reach a system service.
- For system-wide installation, `/etc/ld.so.preload` contains the injector path
  and is readable by the application user. musl does not use this glibc preload
  file; use `LD_PRELOAD` for musl-based applications.
- The application can access the required `/proc/self` files. The injector uses
  them for environment parsing, executable inspection, and runtime detection.
- `OTEL_INJECTOR_DISABLED` is not set to a true value, and process filters do
  not exclude the application.

The Linux dynamic linker restricts or ignores `LD_PRELOAD` in secure-execution
mode, such as for certain set-user-ID executables. Do not weaken these
protections to instrument privileged applications.

## The injector runs, but the instrumentation does not load

All agent paths are empty by default. Loading `libotelinject.so` alone does not
install an agent. Check [agent paths](../configuration/#agent-paths), language
package installation, file permissions, and the application's final
configuration.

Remember that drop-ins override the main configuration file, and process
environment overrides take precedence over both. In v0.12.1, symbolic links in
`conf.d` are ignored; use regular `.conf` files. A custom
`OTEL_INJECTOR_CONFIG_FILE` does not disable the default drop-in directory.

Check the runtime-specific conditions:

- **Java:** The JAR must be accessible, and the injector must establish a Java
  version at or above the configured minimum. Inspect debug logs if version
  detection fails. Do not disable the version check merely to force an
  incompatible Java agent to load.
- **Node.js:** The configured path must exist and its dependencies must be
  resolvable. If another runtime fails after `NODE_OPTIONS` is added, restrict
  or disable Node.js injection for that process. v0.12.1 does not perform
  Node.js runtime detection.
- **.NET:** Existing `CORECLR_ENABLE_PROFILING`, `CORECLR_PROFILER`,
  `CORECLR_PROFILER_PATH`, `DOTNET_ADDITIONAL_DEPS`, `DOTNET_SHARED_STORE`, or
  `DOTNET_STARTUP_HOOKS` causes the injector to skip .NET injection. This
  applies even to empty values. Also check the required agent files and
  application metadata. The injector skips clearly unsupported target frameworks
  and dependency graphs already referencing OpenTelemetry packages.
- **Python:** The configured prefix must contain the matching `glibc` or `musl`
  directory with a working bootstrap and compatible dependencies. Check whether
  Python options such as `-E`, `-I`, or `-S` prevent the bootstrap from loading.
- **Ruby:** Check that the libc-specific bootstrap file exists and that
  `OTEL_RUBY_ADDITIONAL_GEM_PATH` was not already set. A configured prefix
  containing whitespace is rejected.

When an application already has instrumentation, choose one installation method.
Do not remove another agent's configuration blindly or rely on the injector to
detect every possible form of existing instrumentation.

## Instrumentation loads, but telemetry is missing

The injector does not export telemetry. Check the language instrumentation's
logs and [troubleshooting documentation](/docs/zero-code/), then verify:

1. The application exercises a library supported by that instrumentation.
2. The SDK is not disabled, and sampling or signal-specific settings do not
   suppress the expected telemetry.
3. The OTLP protocol and endpoint match the receiver. Common defaults are port
   `4317` for OTLP/gRPC and `4318` for OTLP/HTTP; configuring a port alone does
   not select the protocol.
4. The endpoint is reachable from the application's network namespace. In a
   container, `localhost` refers to that container, not the host or a Collector
   in another container.
5. TLS, authentication, and the Collector's receivers and pipelines are
   configured for the expected signals.

See
[OTLP exporter configuration](/docs/languages/sdk-configuration/otlp-exporter/)
and [Collector troubleshooting](/docs/collector/troubleshooting/).

## Configuration or resource attributes have unexpected values

Check `/etc/opentelemetry/injector/default_env.conf`, or the file selected by
`all_auto_instrumentation_agents_env_path`. In v0.12.1, its values **overwrite**
existing environment variables, despite its name. An `OTEL_RESOURCE_ATTRIBUTES`
entry in this file also replaces the injector's enriched value rather than
merging with it.

Without that overwrite, existing `OTEL_RESOURCE_ATTRIBUTES` keys take precedence
over injector-provided attributes. At the SDK level, `OTEL_SERVICE_NAME` takes
precedence over `service.name` in resource attributes. See
[Resource attributes](../configuration/#resource-attributes).

Disabling injection or excluding a process does not clear variables inherited
from its parent. Restart from a clean launch environment when testing changes.
Existing processes do not reload configuration.

## Roll back and report a problem

For a per-process deployment, stop the application and relaunch without the
injector's `LD_PRELOAD` entry. For a packaged deployment, use the package
manager to uninstall the injector and verify that its preload registration was
removed. Do not delete a library while leaving it registered in
`/etc/ld.so.preload`. Preserve unrelated preload entries. See
[Stop injecting](../getting-started/#stop-injecting) and
[System-wide installation](../getting-started/#system-wide-installation).

If the issue persists, [open an injector issue][] with:

- Injector version, installation method, and language instrumentation version.
- Linux distribution, libc, CPU architecture, and runtime version.
- A minimal reproduction and relevant configuration, with secrets removed.
- Redacted injector and instrumentation logs.
- Whether the application works without injection.

[open an injector issue]:
  https://github.com/open-telemetry/opentelemetry-injector/issues/new/choose
