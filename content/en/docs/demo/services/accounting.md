---
title: Accounting Service
linkTitle: Accounting
aliases: [accountingservice]
cSpell:ignore: CORECLR PLAINTEXT SASL SCRAM
---

This service calculates the total amount of sold products. This calculation is
currently mocked and received orders are printed out. Once a record is retrieved
from Kafka, it is saved to the database (PostgreSQL).

[Accounting Service](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/accounting/)

## Auto-instrumentation

This service relies on the OpenTelemetry .NET Automatic Instrumentation to
automatically instrument libraries such as Kafka, and to configure the
OpenTelemetry SDK. The instrumentation is added via Nuget package
[OpenTelemetry.AutoInstrumentation](https://www.nuget.org/packages/OpenTelemetry.AutoInstrumentation)
and activated using environment variables that are sourced from `instrument.sh`.
Using this installation approach also guarantees that all instrumentation
dependencies are properly aligned with the application.

At startup, the service prints its `DOTNET_`, `CORECLR_`, `OTEL_`, and `KAFKA_`
environment variables, which helps to verify the instrumentation configuration.
Values of variables whose names indicate a secret, such as
`OTEL_EXPORTER_OTLP_HEADERS` or `KAFKA_SASL_PASSWORD`, are printed as
`[REDACTED]`.

## Kafka connection

The service consumes orders from the Kafka broker set in `KAFKA_ADDR`, using the
topic set in `KAFKA_TOPIC`. The following optional environment variables
configure TLS and SASL authentication for Kafka clusters that require it:

- `KAFKA_SECURITY_PROTOCOL`: `PLAINTEXT` (default when unset), `SSL`,
  `SASL_PLAINTEXT`, or `SASL_SSL`.
- `KAFKA_SASL_MECHANISM`: `PLAIN` (default), `SCRAM-SHA-256`, or
  `SCRAM-SHA-512`. Only valid with `SASL_PLAINTEXT` or `SASL_SSL`.
- `KAFKA_SASL_USERNAME` and `KAFKA_SASL_PASSWORD`: credentials, required when a
  SASL security protocol is selected.
- `KAFKA_SSL_CA_LOCATION`: optional path to a CA bundle for `SSL` and `SASL_SSL`
  connections, for example, for a private CA.

Unsupported values, or SASL settings without a SASL security protocol, make the
service fail at startup instead of being silently ignored.

## Publishing

The Docker build passes a Linux runtime identifier to `dotnet publish` to
include the native instrumentation components for the target architecture.

```sh
dotnet publish "./Accounting/Accounting.csproj" -r linux-$TARGETARCH -c $BUILD_CONFIGURATION --no-restore -o /app/publish /p:UseAppHost=false
```
