---
title: Configure the OpenTelemetry Injector
linkTitle: Configuration
description:
  Configure agent paths, process selection, environment defaults, and resource
  attributes.
weight: 20
cSpell:ignore: glibc musl PYTHONPATH sitecustomize
---

The injector can be configured to choose which applications to instrument and
where to find their agents. Configure the agents to choose what telemetry to
collect and where to send it. These pages describe
[injector v0.12.1](../#version-scope).

The files serve different purposes:

| Location                                       | What to put there                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `/etc/opentelemetry/injector/injector.conf`    | Injector settings, such as agent paths and process filters                                 |
| `/etc/opentelemetry/injector/conf.d/*.conf`    | Additional injector settings, including agent paths supplied by language packages          |
| `/etc/opentelemetry/injector/default_env.conf` | `OTEL_` environment variables to apply to every process that passes the injector's filters |

Put settings that differ between applications, such as `OTEL_SERVICE_NAME`, in
each application's launch environment. Leave them out of a shared
`default_env.conf`: values in that file replace the application's own values.

## Configuration files and precedence

The injector reads these sources at process startup, from lowest to highest
priority:

1. Built-in defaults. All language instrumentation paths are empty, so no
   language instrumentation is enabled by default.
2. The main file, `/etc/opentelemetry/injector/injector.conf`. Set
   `OTEL_INJECTOR_CONFIG_FILE` in the process environment to use another file.
3. Files ending in `.conf` in `/etc/opentelemetry/injector/conf.d/`, in
   alphabetical order. Later files override earlier scalar values;
   process-filter lists accumulate across files. Set `OTEL_INJECTOR_CONFIG_DIR`
   to use another directory.
4. Process environment overrides for settings that have a corresponding
   environment variable.

Selecting a different main file does not disable drop-ins. In v0.12.1, drop-ins
must be regular files: symbolic links are ignored.

Files contain one `key=value` assignment per line. Blank lines and comments
beginning with `#` are ignored. Whitespace around keys and values is trimmed.
These files are not shell scripts: do not use `export`, shell variable
expansion, or shell quoting around values.

```ini
# /etc/opentelemetry/injector/injector.conf
jvm_auto_instrumentation_agent_path=/usr/lib/opentelemetry/java/opentelemetry-javaagent.jar
all_auto_instrumentation_agents_env_path=/etc/opentelemetry/injector/default_env.conf
```

Use absolute paths accessible to the application user. Restart the application
to apply changes.

## Agent paths

Each of these settings defaults to an empty string. An empty path disables
injection for that runtime. Installing a language package can supply a path
through a drop-in file.

| Configuration key                               | Environment override                            | Value                                                          |
| ----------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| `jvm_auto_instrumentation_agent_path`           | `JVM_AUTO_INSTRUMENTATION_AGENT_PATH`           | Java agent JAR file                                            |
| `nodejs_auto_instrumentation_agent_path`        | `NODEJS_AUTO_INSTRUMENTATION_AGENT_PATH`        | Node.js module or entry point passed to `--require`            |
| `dotnet_auto_instrumentation_agent_path_prefix` | `DOTNET_AUTO_INSTRUMENTATION_AGENT_PATH_PREFIX` | Root directory containing the .NET instrumentation layout      |
| `python_auto_instrumentation_agent_path_prefix` | `PYTHON_AUTO_INSTRUMENTATION_AGENT_PATH_PREFIX` | Root directory containing libc-specific Python instrumentation |
| `ruby_auto_instrumentation_agent_path_prefix`   | `RUBY_AUTO_INSTRUMENTATION_AGENT_PATH_PREFIX`   | Root directory of the Ruby bootstrap and gems                  |

The paths must match the instrumentation's layout. Each language has its own
requirements described below:

- **Java:** The injector checks that the JAR is accessible. It preserves
  existing `JAVA_TOOL_OPTIONS` and avoids appending the same
  `-javaagent:<configured path>` string twice. This is not general detection of
  existing instrumentation. Check other agent paths, Java option variables, and
  the application's command line yourself to avoid loading multiple agents.
- **Node.js:** The configured path must be accessible and resolvable by Node.js.
  In v0.12.1, the injector adds the require option without first verifying that
  the executable is Node.js. Scope the configuration carefully when other
  runtimes, such as Deno, also read `NODE_OPTIONS`.
- **.NET:** The injector selects `glibc` or `musl` under the configured root,
  then a runtime identifier such as `linux-x64` or `linux-musl-arm64` for the
  native profiler. It requires the native profiler, instrumentation home, and
  managed startup-hook file to be accessible. `AdditionalDeps` and `store`
  directories are optional.
- **Python:** The injector appends `glibc` or `musl` to the configured root,
  checks that the directory is accessible, and prepends it to `PYTHONPATH`. That
  directory must provide the instrumentation bootstrap, typically
  `sitecustomize.py`, and its dependencies. Python modes that ignore environment
  variables or skip `site` initialization can prevent loading it.
- **Ruby:** The injector expects `opentelemetry-auto-instrumentation.rb` in the
  `glibc` or `musl` directory under the configured root. It points
  `OTEL_RUBY_ADDITIONAL_GEM_PATH` to that same directory. Injection is skipped
  if the bootstrap is inaccessible or `OTEL_RUBY_ADDITIONAL_GEM_PATH` is already
  set. See the [release configuration reference][] for the expected layout.

### Minimum runtime versions

| Configuration key                                          | Environment override                                       | Default |
| ---------------------------------------------------------- | ---------------------------------------------------------- | ------- |
| `jvm_auto_instrumentation_minimum_java_major_version`      | `JVM_AUTO_INSTRUMENTATION_MINIMUM_JAVA_MAJOR_VERSION`      | `8`     |
| `dotnet_auto_instrumentation_minimum_dotnet_major_version` | `DOTNET_AUTO_INSTRUMENTATION_MINIMUM_DOTNET_MAJOR_VERSION` | `8`     |

For Java, the injector skips injection if it detects an older version **or
cannot establish the Java version**. Setting the Java minimum to `0` disables
this check; it does not make an incompatible agent work on older Java versions.

For .NET, the injector examines adjacent application metadata when available. It
skips injection for a clearly unsupported target framework or a dependency graph
that already references OpenTelemetry packages. Missing, unreadable, or
malformed metadata does not prevent injection. These checks do not replace the
[instrumentation's compatibility requirements](/docs/zero-code/dotnet/).

### Java agent extensions

Set `OTEL_INJECTOR_JAVAAGENT_EXTENSIONS` in the launch environment to a
comma-separated list of extension paths. When Java injection is configured and
not disabled, the injector appends these paths to `OTEL_JAVAAGENT_EXTENSIONS`,
preserving existing entries and avoiding duplicates. This merge runs after the
environment defaults file is applied. The injector does not validate the
extension files; follow the
[Java agent extension documentation](/docs/zero-code/java/agent/extensions/).

## Disable injection

To skip the injector entirely, set this variable in the application's launch
environment:

```sh
OTEL_INJECTOR_DISABLED=true
```

Accepted true values are `true`, `t`, and `1`, case-insensitively. This is an
environment-only control, not an `injector.conf` key. It does not unload the
library or remove variables inherited from a parent process.

To disable selected language integrations while retaining environment defaults
and resource attribute enrichment, use:

```ini
auto_instrumentation_disabled=dotnet,python
```

The corresponding environment override is
`OTEL_INJECTOR_AUTO_INSTRUMENTATION_DISABLED`. Values are comma-separated
runtime names: `dotnet`, `jvm`, `nodejs`, `python`, and `ruby`. Use `*` by
itself to disable all language integrations. For v0.12.1, do not combine `*`
with runtime names (this is fixed in later versions.)

`OTEL_SDK_DISABLED` is a separate, standard SDK setting. It is interpreted by
the instrumentation and does not stop the injector from changing the
environment.

## Process filters

| Configuration key        | Environment override                   |
| ------------------------ | -------------------------------------- |
| `include_paths`          | `OTEL_INJECTOR_INCLUDE_PATHS`          |
| `exclude_paths`          | `OTEL_INJECTOR_EXCLUDE_PATHS`          |
| `include_with_arguments` | `OTEL_INJECTOR_INCLUDE_WITH_ARGUMENTS` |
| `exclude_with_arguments` | `OTEL_INJECTOR_EXCLUDE_WITH_ARGUMENTS` |

Repeated filter settings in the main file and drop-ins append patterns to the
same list. A corresponding environment override replaces that entire list; an
empty environment value clears it.

Each value is a comma-separated list of case-sensitive glob patterns. `*`
matches zero or more characters, including `/`, and `?` matches one character.
These are not regular expressions.

Path patterns match the resolved executable path, not the script or JAR it runs.
Argument patterns match individual command-line arguments, excluding the
executable name, not the whole command line.

- Empty include lists impose no restriction.
- Within a list, matching any pattern satisfies that list.
- If both include settings are nonempty, **both** must match.
- Matching either exclude list prevents injection, even if an include matches.

For example, allow Java applications under `/srv/orders`, except a migration
JAR:

```ini
include_paths=*/bin/java
include_with_arguments=/srv/orders/*.jar
exclude_with_arguments=/srv/orders/migrate.jar
```

Filtering skips all injector modifications for that process, including defaults
and resource attributes. It does not undo modifications inherited from a parent
process. If the injector cannot resolve the executable path or read the command
line, it skips filter evaluation and continues. Filters are not a security
boundary.

## Environment defaults for instrumentation

Put settings shared by your applications, such as the export endpoint and
protocol, in `/etc/opentelemetry/injector/default_env.conf`. For a local
OTLP/HTTP receiver:

```ini
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

To use another file, set `all_auto_instrumentation_agents_env_path` in the
injector configuration. An empty path disables the file. In v0.12.1, this
setting has no environment override.

The upstream injector accepts only names starting with `OTEL_` in this file.
Custom builds can change the allowed prefixes. Despite the file's name, its
values **overwrite existing process environment variables** in v0.12.1. This is
different from the precedence of injector configuration keys. Do not put
settings in this shared file if individual applications must control them
through their launch environment.

Defaults are applied after the injector's configuration and resource-attribute
processing. Put injector controls such as `OTEL_INJECTOR_DISABLED` and
`OTEL_INJECTOR_LOG_LEVEL` in the launch environment, not in this defaults file.

A defaults file value for `OTEL_RESOURCE_ATTRIBUTES` replaces the entire value,
including attributes added by resource enrichment; it is not merged. To combine
attributes using the rules below, omit `OTEL_RESOURCE_ATTRIBUTES` from the
defaults file and provide attributes in the launch environment instead.

Use the standard [SDK environment variables][] and [OTLP exporter settings][]
supported by your instrumentation. Use a distinct `OTEL_SERVICE_NAME` for each
logical service, rather than giving unrelated applications a shared host-wide
service name.

## Resource attributes

The injector can supplement `OTEL_RESOURCE_ATTRIBUTES` from the following launch
environment variables:

| Environment variable               | Resource attribute   |
| ---------------------------------- | -------------------- |
| `OTEL_INJECTOR_SERVICE_NAME`       | `service.name`       |
| `OTEL_INJECTOR_SERVICE_VERSION`    | `service.version`    |
| `OTEL_INJECTOR_SERVICE_NAMESPACE`  | `service.namespace`  |
| `OTEL_INJECTOR_K8S_NAMESPACE_NAME` | `k8s.namespace.name` |
| `OTEL_INJECTOR_K8S_POD_NAME`       | `k8s.pod.name`       |
| `OTEL_INJECTOR_K8S_POD_UID`        | `k8s.pod.uid`        |
| `OTEL_INJECTOR_K8S_CONTAINER_NAME` | `k8s.container.name` |

The `k8s.container.name` key above is the injector's v0.12.1 mapping, not the
semantic convention's `container.name`. For the standard container name
attribute, set `container.name` through `OTEL_RESOURCE_ATTRIBUTES` or
`OTEL_INJECTOR_RESOURCE_ATTRIBUTES` instead.

You can also set `OTEL_INJECTOR_RESOURCE_ATTRIBUTES` to comma-separated
`key=value` pairs. For each attribute key, priority is:

1. Existing `OTEL_RESOURCE_ATTRIBUTES`.
2. `OTEL_INJECTOR_RESOURCE_ATTRIBUTES`.
3. The individual mappings in the table above.

For example, these launch environment variables:

```sh
OTEL_RESOURCE_ATTRIBUTES=service.version=1.2.0
OTEL_INJECTOR_RESOURCE_ATTRIBUTES=deployment.environment.name=staging
OTEL_INJECTOR_SERVICE_VERSION=2.0.0
OTEL_INJECTOR_SERVICE_NAMESPACE=payments
```

produce the following value, provided the defaults file does not overwrite it:

```text
OTEL_RESOURCE_ATTRIBUTES=service.version=1.2.0,deployment.environment.name=staging,service.namespace=payments
```

The standard `OTEL_SERVICE_NAME`, when set, takes precedence over `service.name`
in `OTEL_RESOURCE_ATTRIBUTES` at the SDK level. Prefer standard environment
variables when configuring an application directly. The injector-specific
variables are useful for deployment tooling that supplies additional metadata.

The injector does not query the Kubernetes API or automatically read pod labels.
Your deployment tooling must supply those values, for example through the
[Kubernetes Downward API][]. Choose attribute names from the
[OpenTelemetry semantic conventions](/docs/specs/semconv/resource/).

[release configuration reference]:
  https://github.com/open-telemetry/opentelemetry-injector/blob/v0.12.1/README.md
[SDK environment variables]:
  /docs/specs/otel/configuration/sdk-environment-variables/
[OTLP exporter settings]: /docs/languages/sdk-configuration/otlp-exporter/
[Kubernetes Downward API]:
  https://kubernetes.io/docs/concepts/workloads/pods/downward-api/
