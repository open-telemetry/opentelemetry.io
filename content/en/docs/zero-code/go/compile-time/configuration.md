---
title: Configuration
description:
  Configure the otelc tool and the telemetry produced by instrumented
  applications.
weight: 20
cSpell:ignore: nethttp
---

Configuration happens at two points: build time, where you control how the
`otelc` tool instruments your application, and runtime, where the standard
OpenTelemetry environment variables control the telemetry the instrumented
application produces.

## The otelc command

`otelc` wraps the Go toolchain. Its subcommands:

| Command         | Purpose                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `otelc go …`    | Run a `go` command (such as `go build`, `go install`, `go run`, or `go test`) with instrumentation  |
| `otelc setup`   | Set up the environment for instrumentation                                                          |
| `otelc pin`     | Generate or update `otel.instrumentation.go` to pin instrumentation packages for the current module |
| `otelc cleanup` | Remove all artifacts created by the setup and build phases                                          |
| `otelc version` | Print the tool version                                                                              |

Flags are passed before the subcommand:

| Flag                   | Environment variable  | Purpose                                                                     |
| ---------------------- | --------------------- | --------------------------------------------------------------------------- |
| `--rules <path>`       | `OTELC_RULES`         | Use a custom instrumentation rules file, directory, or comma-separated list |
| `--debug`, `-d`        | `OTELC_DEBUG=1`       | Enable debug logging for the build                                          |
| `--work-dir`, `-w`     | `OTELC_WORK_DIR`      | Directory for working files written during the build                        |
| `--timeout <duration>` | `OTELC_BUILD_TIMEOUT` | Limit the entire `otelc go` invocation (setup, `go`, and `toolexec`)        |

For example, to build with a custom rules file and debug output:

```sh
otelc --rules my-rules.yaml --debug go build -o myapp .
```

> [!NOTE]
>
> `OTELC_RULES` takes precedence over `--rules` and all other rule sources. When
> `OTELC_RULES` is set, `--rules`, `otel.instrumentation.go`, and automatic
> manifest discovery are ignored.

To fail fast if a build exceeds a fixed duration (added in `otelc v1.3.0`):

```sh
otelc --timeout 10m go build -o myapp .
```

> [!NOTE]
>
> For `otelc go test`, `--timeout` bounds the entire `otelc` invocation
> including setup. Prefer `go test -timeout` to bound only the test binary run.

## Pinning instrumentations (`otelc pin`)

By default, `otelc` discovers applicable instrumentations from the
[`opentelemetry-go-compile-contrib`](https://github.com/open-telemetry/opentelemetry-go-compile-contrib)
manifest at build time. For reproducible, source-controlled builds, run
`otelc pin` in your module directory:

```sh
otelc pin
```

`otelc pin` discovers applicable instrumentation packages for your module's
dependencies, creates or updates `otel.instrumentation.go` (or the alias
`otelc.tool.go`) next to `go.mod`, and runs `go mod tidy`:

```go
//go:build tools

package tools

import (
	_ "go.opentelemetry.io/otelc-contrib/instrumentation/go.opentelemetry.io/otel/init"
	_ "go.opentelemetry.io/otelc-contrib/instrumentation/net/http/otelchttp/client"
	_ "go.opentelemetry.io/otelc-contrib/instrumentation/net/http/otelchttp/server"
)
```

Because `otel.instrumentation.go` uses standard Go blank imports guarded by
`//go:build tools`, your instrumentations are tracked, pinned, audited, and
updated in `go.mod` and `go.sum` just like regular Go module dependencies. When
`otel.instrumentation.go` is present, `otelc` loads only the rules from the
declared packages and skips automatic discovery.

## Runtime environment variables

Instrumented applications respect the standard OpenTelemetry
[SDK environment variables](/docs/languages/sdk-configuration/) for exporters,
resources, and service identity, for example:

- `OTEL_SERVICE_NAME`: service name reported with telemetry
- `OTEL_EXPORTER_OTLP_ENDPOINT`: OTLP endpoint to export to
- `OTEL_RESOURCE_ATTRIBUTES`: additional resource attributes

In addition, the following variables control which injected instrumentations are
active at runtime:

| Variable                            | Purpose                                                                                                                                |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `OTEL_GO_ENABLED_INSTRUMENTATIONS`  | Comma-separated list of instrumentations to enable, for example `nethttp,grpc`. When set, only the listed instrumentations are active. |
| `OTEL_GO_DISABLED_INSTRUMENTATIONS` | Comma-separated list of instrumentations to disable.                                                                                   |

## Custom instrumentation rules

Which code gets instrumented is driven by declarative YAML rules. Each rule
names a target package, optionally narrows the match with selectors, and
declares what to inject. For example, the following rule calls hook functions at
the entry and exit of `(*sql.DB).Exec`:

```yaml
instrument_sql_exec:
  target: database/sql
  where:
    func: Exec
    recv: '*DB'
  do:
    - inject_hooks:
        before: BeforeExec
        after: AfterExec
        path: github.com/example/sqlinstr
```

Pass a custom rules path to the build with `--rules` (or `OTELC_RULES`). Go
packages can also ship rules in `otelc.yml` or `*.otelc.yml` files next to the
code; a blank import for that package in your application's
`otel.instrumentation.go` activates them. Rules support several injection
mechanisms beyond function hooks, including struct field injection, call-site
wrapping, and file addition. For the complete schema and rule type reference,
see the
[instrumentation rules documentation](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/blob/main/docs/rules.md)
in the repository.

### Source directives (`//otelc:ignore`)

You can exclude specific functions, files, or call sites from instrumentation by
annotating your Go source code directly (with **no space after `//`**):

- **Ignore a function**: place `//otelc:ignore` directly above the function or
  method declaration.
- **Ignore a file**: place `//otelc:ignore` in the leading comment block before
  the `package` clause. Use `//otelc:instrument` above a specific function in
  that file to opt it back into function rules.
- **Ignore a call site**: place `//otelc:ignore` directly above a single-call
  statement (such as `db, err := sql.Open(...)`). The annotated statement must
  not `return`, `break`, `continue`, or jump out of its enclosing block (for
  example, `return db.Query(...)` fails the build; assign the call result to a
  variable first).
