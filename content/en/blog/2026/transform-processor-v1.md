---
title: Transform processor reaches v1
linkTitle: Transform Processor v1
date: 2026-12-01 # TODO: update to the publish date
author: '[Tyler Helmuth](https://github.com/TylerHelmuth) (Grafana Labs)'
draft: true # TODO: remove once the post is ready to publish
issue: TODO # TODO: open a blog post issue on opentelemetry.io and add its number
sig: Collector SIG
cSpell:ignore: Braydon Helmuth Kains LEEF nrdot spanlink xtransformprocessor
---

The
[Transform Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor)
is now v1. Starting with opentelemetry-collector-contrib v1.6.0, the Transform
Processor is stable for traces, metrics, and logs.

The release of v1 means the Transform Processor meets the Collector's
['stable' stability criteria](https://github.com/open-telemetry/opentelemetry-collector/blob/ebfdf90d82abe991c69554b31f2efc4a96622803/docs/component-stability.md#stable)
for testing, benchmarking, documentation, and telemetry. It also comes with a
compatibility promise for all of 1.x. If you use the Transform Processor you
have a guarantee the configuration and behavior of the processor stays backwards
compatible. To anyone building components on top of the Transform Processor, the
Go API will also remain compatible.

## What the v1 guarantee covers

Before promoting the processor, we
[reviewed every configuration field](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51251).
The whole configuration is now frozen for 1.x, including the options that turn
on experimental features. That covers the top-level `error_mode`, `flatten`, and
the `trace_statements`, `metric_statements`, `log_statements`, and
`profile_statements` lists. It also covers every field of the
[advanced configuration](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#advanced-config)
style: `context`, `conditions`, `statements`, `shared_cache`, and the per-group
`error_mode`. We can add new options in a minor release, but we won't remove or
rename existing ones or change what they do.

Both ways of writing statements are part of v1. You can write a flat list and
let the processor
[infer the OTTL context](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#context-inference)
from the paths:

```yaml
transform:
  log_statements:
    - set(log.attributes["environment"], "production")
```

Or you can group statements under an explicit `context`:

```yaml
transform:
  log_statements:
    - context: log
      statements:
        - set(attributes["environment"], "production")
```

We support both on purpose. You don't need to rewrite a working configuration in
the newer style to stay on 1.x, although we highly recommend the `context.path`
style as it is what we'll keep in an eventual v2.

The processor also has its own functions on top of OTTL's standard set. These
are the functions that only make sense inside the Transform Processor, like
converting one metric type to another. They include metric functions such as
`extract_sum_metric`, `convert_sum_to_gauge`, and `merge_histogram_buckets`, the
log parsing functions `ParseCEF`, `ParseCLF`, `ParseELF`, and `ParseLEEF`, and
`set_semconv_span_name` for spans. All of them are
[frozen](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#function-stability).
For the life of 1.x we won't remove any of them or change their signature or
behavior in a backward-incompatible way. OTTL's own syntax and standard
functions are covered by the [OTTL v1 guarantee](/blog/2026/ottl-v1/).

Freezing functions means we have to be a lot more careful about adding new ones,
so new processor functions follow the same process as new OTTL functions. They
start out as experimental, and statements that use them only parse when you
enable the
[`processor.transform.enableExperimentalFunctions`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#processortransformenableexperimentalfunctions)
feature gate. An experimental function can change or disappear in any release.
Before we promote one, it needs to spend at least two minor releases as
experimental and have complete tests and documentation. It also needs real
demand from users, no open proposals to change it, and sign-off from the code
owners. There are no experimental processor functions yet, so today the gate
doesn't unlock anything.

The Go API guarantee matters if you build a custom Transform Processor.
`NewFactoryWithOptions` and the `With*Functions` options let you create a
Transform Processor with your own OTTL functions, and the `Default*Functions`
helpers return the functions the processor ships with. Code that uses them will
keep compiling against every 1.x release.

Items that are outside the guarantee:

- Profiles support is in development. The `profile_statements` option in the
  configuration is frozen, but the profiles signal and the `profile` context
  behind it are controlled by the
  [`processor.transform.enableProfiles`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#processortransformenableprofiles)
  feature gate, which is enabled by default.
- The
  [`flatten.log`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#transformflattenlogs)
  configuration option is frozen, but flattening still requires the alpha
  `transform.flatten.logs` feature gate.
- Experimental Go APIs, such as `WithProfileFunctions`, `WithResourceFunctions`,
  and `WithScopeFunctions`, live in the
  [`xtransformprocessor` module](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/xtransformprocessor),
  which is versioned separately at 0.x.
- OTTL's experimental functions, including the
  [lambda-powered functions](/blog/2026/lambda-powered-function-land-in-ottl/),
  follow OTTL's rules and still need OTTL's feature gates.

## What changes when you upgrade

In the releases leading up to v1 we cleaned out things we didn't want to carry
for all of 1.x. The change most users will notice is the default `error_mode`,
which is now `ignore` instead of `propagate`. With `propagate`, one failing
statement dropped the whole payload, valid data included. If you depend on
`propagate`, set it explicitly. We also replaced the `flatten_data` option with
`flatten.log`, and removed the `processor.transform.defaultErrorModeIgnore` and
`processor.transform.ConvertBetweenSumAndGaugeMetricContext` feature gates,
which had already reached stable. If you still pass either gate to the
Collector, remove it before you upgrade.

If you're jumping several releases at once, read the
[contrib changelog](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/CHANGELOG.md)
entries for `processor/transform` between your version and v1.6.0.

## Watching the processor

So how do you know if your statements are working? The Transform Processor
doesn't emit any metrics of its own. Instead, it relies on the
[telemetry the Collector produces for every processor](/docs/collector/internal-telemetry/):
`otelcol_processor_incoming_items`, `otelcol_processor_outgoing_items`, and
`otelcol_processor_internal_duration`. With the default `ignore` error mode, the
processor logs each failed statement or condition at `warn` level. If you use
`propagate`, the `otelcol_receiver_refused_*` metrics on the receiver that feeds
the pipeline show when the processor returned an error.

When a statement doesn't do what you expect, set the Collector's log level to
`debug`. OTTL then logs the context it inferred for each statement group, the
data before and after every statement, and the result of each condition. It's a
lot of output, but it shows you exactly how OTTL sees your data. The
[troubleshooting guide](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#troubleshooting)
has an example.

## How we got here

The Transform Processor started in January 2022 as the
["query language transform processor"](https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/7047).
That query language became OTTL, and the Transform Processor was its first home.
The processor reached beta in v0.126.0, and today it ships in the `otelcol`,
`otelcol-contrib`, and `otelcol-k8s` distributions. In the
[2026 Collector survey](/blog/2026/otel-collector-follow-up-survey-analysis/),
its usage increased over 2025.

Stabilizing the processor is part of the Collector SIG's
["Stable by Default"](/blog/2025/stability-proposal-announcement/) work and the
broader effort to
[stabilize the most-used Collector components](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/44130).
We opened the
[stability tracking issue](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/47306)
in April 2026 and worked through the
[testing](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51243),
[documentation](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51252),
[observability](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51253),
and
[configuration](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51251)
reviews. The Transform Processor's v1 also depended on
[OTTL reaching v1](/blog/2026/ottl-v1/).

The
[graduation request](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/53322),
reviewed by [Braydon Kains](https://github.com/braydonk) (Google), collected
production endorsements from New Relic and Google. New Relic ships the processor
in its `nrdot-collector` distribution, which hundreds of customer accounts run
in production. They use it to truncate attributes to their platform's limits, to
normalize Prometheus attributes to OpenTelemetry semantic conventions in
Kubernetes, and to extract details like the container runtime, cloud ID, and
cluster ID. Google recommends the processor in the public docs for the
Google-Built OpenTelemetry Collector, and the Ops Agent uses OTTL under the
hood, so both external customers and internal teams run it at scale. With those
endorsements in place,
[#53387](https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/53387)
promoted traces, metrics, and logs to stable.

## What comes next

With the Transform Processor at v1, the filter processor is next. We're
[working on promoting it to stable](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/47307).

v1 doesn't mean the Transform Processor is done. There's still a lot we want to
add:

- Profiles support, which will become stable after the profiles signal does.
- Support for resource entity references
  ([#41092](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/41092)),
  which will start in `xtransformprocessor`.
- Extending `flatten` to traces and metrics
  ([#32080](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/32080)).
- Experimental support for transforming span links with the new `spanlink` OTTL
  context
  ([#52621](https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/52621)).
- Metrics that count failed statements and conditions, so failures under
  `error_mode: ignore` are visible without relying on logs
  ([#52158](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/52158)).
- Traces for the processor's own execution
  ([#33433](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/33433)).

If you want to help, try new experimental functions as they land and open an
issue when one doesn't fit your use case. The experimental period is the time to
tell us a function's arguments or behavior are wrong, because once it's
promoted, it's frozen. You can also answer questions, review pull requests, or
pick up an issue labeled
[`processor/transform`](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues?q=is%3Aopen+is%3Aissue+label%3Aprocessor%2Ftransform).
And if you have a transformation the processor can't handle today, we want to
hear about it.

If you're new to the Transform Processor, start with
[Transforming telemetry](/docs/collector/transforming-telemetry/) and come find
us in the `#otel-collector` channel on CNCF Slack.
