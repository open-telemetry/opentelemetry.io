---
title: Configuration
weight: 20
description:
  Point the OpenTelemetry auto-instrumentation on a Linux host at your Collector
  or backend.
cSpell:ignore: metapackage
---

After [installing](../installation/) the system packages, the
[OpenTelemetry Injector](https://github.com/open-telemetry/opentelemetry-injector)
instruments supported applications and exports telemetry using OTLP to
`localhost` by default: port `4317` for OTLP/gRPC and port `4318` for OTLP/HTTP.
This page describes how to get that telemetry to your backend, either through a
local Collector or directly, and how to configure the SDKs for each.

## Run a local Collector (recommended) {#run-a-local-collector}

The recommended setup is to run an [OpenTelemetry Collector](/docs/collector/)
on the host that receives the telemetry on `localhost` and forwards it to your
backend. This way, all the applications on the host share one egress point, one
set of credentials, and one place to apply processing such as batching, retries,
resource enrichment, or attribute scrubbing before the data leaves the host.

> [!NOTE]
>
> The Collector is not yet part of the base metapackage; you install and run it
> separately for now. To set it up, follow
> [Install the Collector on Linux](/docs/collector/install/binary/linux/), then
> [configure](/docs/collector/configuration/) an exporter for your backend.

If you don't run a local Collector, configure the SDKs to export to your backend
directly instead, as described in the next section.

## Configure the SDKs

All the SDK settings in this section go into the injector environment file,
`/etc/opentelemetry/injector/default_env.conf`. The injector applies every
variable in that file to every process it instruments, unless the process
already sets that variable in its own environment. Restart your applications for
changes to take effect.

### With a configuration file

The recommended way to configure the SDKs is a
[declarative configuration](/docs/languages/sdk-configuration/declarative-configuration/)
file. You rarely need to write one from scratch: each language package ships a
reference file at `/etc/opentelemetry/<language>/otel-config.yaml`, where
`<language>` is `java`, `nodejs`, `dotnet`, or `python`. The schema is the same
for all languages, but each reference file only contains the sections that its
SDK needs. Copy or adapt a reference file to a location of your choice.

The reference files export using OTLP/HTTP and read the exporter endpoint,
headers, and service name from the standard environment variables, so you set
your destination in `default_env.conf`:

{{< tabpane text=true >}} {{% tab "Local Collector" %}}

When `OTEL_EXPORTER_OTLP_ENDPOINT` is not set, the reference files export to
`http://localhost:4318`, where a local Collector receives OTLP/HTTP. You don't
need to set anything.

{{% /tab %}} {{% tab Backend %}}

Set the endpoint and any headers your backend requires, for example an API key:

```conf
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp.example.com
OTEL_EXPORTER_OTLP_HEADERS=api-key=REPLACE_ME
```

The reference files append the signal path, such as `/v1/traces`, to
`OTEL_EXPORTER_OTLP_ENDPOINT`. Set it to the base URL of an OTLP/HTTP endpoint.

{{% /tab %}} {{< /tabpane >}}

Then activate your configuration file by adding `OTEL_CONFIG_FILE` to
`default_env.conf`:

```conf
OTEL_CONFIG_FILE=/etc/opentelemetry/config.yaml
```

> [!NOTE]
>
> For .NET, file-based configuration also requires
> `OTEL_EXPERIMENTAL_FILE_BASED_CONFIGURATION_ENABLED=true`. Without it, the
> configuration file is silently ignored.

Once `OTEL_CONFIG_FILE` is set, the SDKs ignore the other `OTEL_*` environment
variables, except for those that the configuration file reads explicitly.
Configure everything else, such as sampling, in the configuration file.

### With environment variables

If you prefer not to use a configuration file, set standard OpenTelemetry
[environment variables](/docs/languages/sdk-configuration/) in
`default_env.conf`. Without `OTEL_EXPORTER_OTLP_PROTOCOL`, the Python
auto-instrumentation exports using OTLP/gRPC, while the other languages use
OTLP/HTTP, so set it explicitly:

{{< tabpane text=true >}} {{% tab "Local Collector" %}}

The SDKs already export to `localhost` by default. To send all languages to the
Collector's OTLP/HTTP port:

```conf
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

{{% /tab %}} {{% tab Backend %}}

Set the endpoint, the protocol, and any headers your backend requires, for
example an API key:

```conf
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp.example.com
OTEL_EXPORTER_OTLP_HEADERS=api-key=REPLACE_ME
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

{{% /tab %}} {{< /tabpane >}}

You can configure other SDK behavior the same way, such as
`OTEL_RESOURCE_ATTRIBUTES` or the sampler settings.

> [!NOTE]
>
> Variables in `default_env.conf` apply to every instrumented process. If you
> set `OTEL_SERVICE_NAME` there, all your applications report the same service
> name. To name each application, set `OTEL_SERVICE_NAME` in the application's
> own environment instead, for example with `Environment=` in its systemd unit.

## Next steps

- Learn more about the [OpenTelemetry Collector](/docs/collector/).
- Review the available
  [SDK environment variables](/docs/languages/sdk-configuration/).
