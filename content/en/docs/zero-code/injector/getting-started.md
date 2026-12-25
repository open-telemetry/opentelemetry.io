---
title: Getting started with the OpenTelemetry Injector
linkTitle: Getting started
description:
  Choose system packages for a host-wide deployment or try the injector manually
  with a Java application.
weight: 10
cSpell:ignore: amd64 glibc libotelinject Sigstore uname
---

For a host-wide deployment, use the [OpenTelemetry Packaging][] project's
packages for the injector and language instrumentation. See
[System-wide installation](#system-wide-installation) for package names,
configuration locations, and deployment considerations.

To try the injector manually with one Java application, follow the walkthrough
below. Download the injector and Java agent, configure an OTLP receiver, and
start your application with the injector loaded. Then generate traffic and check
that the receiver gets telemetry.

The manual walkthrough affects only that application and its child processes. It
does not modify `/etc/ld.so.preload` or install system packages.

## Prerequisites

- A Linux x86-64 or ARM64 host with glibc or musl.
- A Java runtime supported by the [OpenTelemetry Java agent][java requirements]
  and a Java application you can restart. The injector's default minimum Java
  major version is 8.
- `curl` to download the injector.
- A Collector or another OTLP receiver. The example uses an OTLP/HTTP receiver
  listening at `http://localhost:4318`. To set up a local Collector, see
  [Quick start](/docs/collector/quick-start/).

Run these steps on a test host before using the injector in production.

## Download the injector and instrumentation

Download the latest released injector library for your CPU architecture into a
directory that you control:

```sh
mkdir -p "$HOME/otel-injector-demo"
cd "$HOME/otel-injector-demo"

case "$(uname -m)" in
  x86_64) arch=amd64 ;;
  aarch64|arm64) arch=arm64 ;;
  *) echo "Unsupported architecture" >&2; exit 1 ;;
esac

curl --fail --location --output libotelinject.so \
  "https://github.com/open-telemetry/opentelemetry-injector/releases/latest/download/libotelinject_${arch}.so"
```

The [release assets][] also include a Sigstore bundle for each library. Apply
your organization's artifact verification policy before loading downloaded code
into an application.

Download `opentelemetry-javaagent.jar` by following the
[Java agent getting started guide](/docs/zero-code/java/agent/getting-started/),
and place it in the same directory. The Java agent and injector are separate
artifacts with independent version numbers.

## Configure injection

Create a configuration file pointing to the Java agent. Use an absolute path
without spaces for this example:

```sh
mkdir -p conf.d
cat > injector.conf <<EOF
jvm_auto_instrumentation_agent_path=$PWD/opentelemetry-javaagent.jar
all_auto_instrumentation_agents_env_path=$PWD/default_env.conf
EOF
```

## Configure where telemetry goes

Set the service name, endpoint, and protocol in `default_env.conf`:

```sh
cat > default_env.conf <<'EOF'
OTEL_SERVICE_NAME=injector-java-example
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
EOF
```

These are standard [SDK environment variables][] and [OTLP exporter settings][].
The injector sets these variables; the Java agent interprets them. Values in
this file overwrite existing variables with the same names in the application's
environment. For per-application settings, leave them out of a shared defaults
file and set them in each application's launch environment.

The example uses an unencrypted loopback endpoint for local testing. In
production, configure the endpoint, TLS, and authentication for your receiver.
Do not put credentials in a world-readable defaults file.

## Start the application

From the example directory, run the following command, replacing
`/path/to/application.jar` with your application:

```sh
LD_PRELOAD="$PWD/libotelinject.so${LD_PRELOAD:+:$LD_PRELOAD}" \
OTEL_INJECTOR_CONFIG_FILE="$PWD/injector.conf" \
OTEL_INJECTOR_CONFIG_DIR="$PWD/conf.d" \
OTEL_INJECTOR_LOG_LEVEL=info \
java -jar /path/to/application.jar
```

The command preserves any existing `LD_PRELOAD` entries. The custom
configuration file, empty drop-in directory, and defaults file keep this example
separate from the default injector configuration locations. This does not
isolate it from an injector already enabled through `/etc/ld.so.preload`; use a
host without a system-wide installation for this walkthrough.

Expect injector messages prefixed with `[otel-injector]` and Java agent startup
messages on standard error.

## Verify that telemetry arrives

Generate traffic through a library supported by the Java agent. In your
Collector or backend, look for telemetry with
`service.name=injector-java-example`. The startup messages show that injection
ran; receiving telemetry confirms that the agent also collected and exported it.

If the agent is not loaded or telemetry is missing, see
[Troubleshooting](../troubleshooting/).

## Stop injecting

Stop the application and start it again without the `LD_PRELOAD` assignment
above. The command-scoped assignment does not change the parent shell's
environment. There is no system-wide configuration to undo in this walkthrough.

To leave the library loaded but skip its environment changes for a new process,
set `OTEL_INJECTOR_DISABLED=true` in that process's launch environment. This
does not remove instrumentation variables inherited from a parent process or
disable an agent configured independently of the injector.

## System-wide installation

The [OpenTelemetry Packaging][] project maintains package repository setup,
supported distributions, and installation instructions. Install
`opentelemetry-injector` together with the package for each language you want to
instrument:

| Language | Package                                    |
| -------- | ------------------------------------------ |
| Java     | `opentelemetry-java-autoinstrumentation`   |
| Node.js  | `opentelemetry-nodejs-autoinstrumentation` |
| .NET     | `opentelemetry-dotnet-autoinstrumentation` |
| Python   | `opentelemetry-python-autoinstrumentation` |

Installing a language package alone does not necessarily install or activate the
injector. Follow the packaging project's instructions for your distribution
rather than assuming these packages are in its default repositories.

The injector package installs the library at
`/usr/lib/opentelemetry/injector/libotelinject.so` and registers it in
`/etc/ld.so.preload`. On glibc-based hosts, this loads it into newly started,
dynamically linked processes across the system. Language packages register their
agent paths through `/etc/opentelemetry/injector/conf.d/`.

Before deploying system-wide:

1. Test your applications with the exact injector and instrumentation versions
   you plan to deploy.
2. Review the scope of injection and configure
   [process filters](../configuration/#process-filters) and exclusions for
   applications that already use instrumentation.
3. Configure telemetry destinations and resource attributes. Do not assign one
   host-wide `OTEL_SERVICE_NAME` to unrelated applications.
4. Restrict writes to the library, instrumentation, and configuration
   directories to trusted administrators. These files affect code loaded into
   other processes.
5. Plan a rollback and restart applications after installation or configuration
   changes. Already running processes are not updated.

Use the package manager to uninstall a packaged injector so its removal scripts
can remove the preload registration before deleting the library. For a manual
system-wide installation, remove only the injector's entry from
`/etc/ld.so.preload` before deleting its library; preserve other preload
entries. Restart affected applications to stop using instrumentation already
loaded into memory. An empty `LD_PRELOAD` does not override
`/etc/ld.so.preload`.

[java requirements]: /docs/zero-code/java/agent/supported-libraries/
[release assets]:
  https://github.com/open-telemetry/opentelemetry-injector/releases/latest
[SDK environment variables]:
  /docs/specs/otel/configuration/sdk-environment-variables/
[OTLP exporter settings]: /docs/languages/sdk-configuration/otlp-exporter/
[OpenTelemetry Packaging]:
  https://github.com/open-telemetry/opentelemetry-packaging#installing
