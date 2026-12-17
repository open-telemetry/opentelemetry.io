---
title: Transforming telemetry
weight: 26
cSpell:ignore: k8sattributes LEEF ottl resourcedetection
---

The OpenTelemetry Collector is a convenient place to transform data before
sending it to a vendor or other systems. Teams use it to clean up data, meet
governance rules, reduce cost, and remove sensitive information.

Processors available from the
[Collector Contrib repository](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor)
support dozens of different transformations on metric, span and log data. For
most transformations, use the transform processor to modify telemetry and the
filter processor to drop it. Both use the
[OpenTelemetry Transformation Language](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/pkg/ottl)
(OTTL). The following sections provide some basic examples to get started.

Processor configuration affects Collector performance. For the transform and
filter processors, CPU and memory use grow with the number and complexity of
your statements or conditions and with the volume of telemetry.

## The transform processor and OTTL

**Processor**:
[transform processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

The transform processor changes traces, metrics, and logs as they move through a
pipeline. You give it a list of OTTL statements for each signal. Each statement
runs a function, optionally only when a condition matches, so one processor can
make many targeted changes. With the transform processor you can:

- Add, update, rename, or delete attributes, and change other fields such as a
  span's name or status or a log record's body.
- Parse JSON, key-value pairs, XML, CSV, and log formats such as CEF, LEEF, and
  Common Log Format out of strings and into attributes.
- Redact sensitive values by hashing them or replacing the parts that match a
  pattern.
- Convert and reshape metrics, for example turning a sum into a gauge,
  extracting a count or sum from a histogram, scaling values, or aggregating
  data points.
- Normalize data by converting case, truncating long values, or setting span
  names that follow semantic conventions.

The `error_mode` setting controls what happens when a statement fails. The
default, `ignore`, logs the error and moves on, so one bad statement doesn't
drop your data.

This configuration copies a log attribute onto the log record's body when the
log record has no body:

```yaml
processors:
  transform:
    error_mode: ignore
    log_statements:
      - set(log.body, log.attributes["message"]) where log.body == nil
```

## Basic filtering

**Processor**:
[filter processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor)

The filter processor drops any telemetry that matches one of its OTTL
conditions.

For example, to _only_ allow span data from services app1, app2, and app3 and
drop data from all other services:

```yaml
processors:
  filter/ottl:
    error_mode: ignore
    trace_conditions:
      - |
        resource.attributes["service.name"] != "app1" and
        resource.attributes["service.name"] != "app2" and
        resource.attributes["service.name"] != "app3"
```

To only drop spans from a service called `service1` while keeping all other
spans:

```yaml
processors:
  filter/ottl:
    error_mode: ignore
    trace_conditions:
      - resource.attributes["service.name"] == "service1"
```

The
[filter processor docs](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor)
have more examples, including filtering on logs and metrics.

## Adding or deleting attributes

**Processor**:
[transform processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

Use the `set` function to add or update an attribute, and `delete_key` to remove
one. For example, this configuration adds an attribute called `account_id` to
all spans and deletes a sensitive header attribute:

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(span.attributes["account_id"], 2245)
      - delete_key(span.attributes, "http.request.header.authorization")
```

`set` overwrites an existing value. To only add the attribute when it's missing,
add a condition such as `where span.attributes["account_id"] == nil`.

The same functions work on [resource attributes](/docs/specs/semconv/resource/),
which describe the entity that produced the telemetry, such as the service,
host, or cluster. For example, this sets the Kubernetes cluster name from
another resource attribute if it isn't already set:

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(resource.attributes["k8s.cluster.name"], resource.attributes["k8s-cluster"]) where resource.attributes["k8s.cluster.name"] == nil and resource.attributes["k8s-cluster"] != nil
```

<!-- prettier-ignore-end -->

To apply the same change to metrics and logs, add the statement under
`metric_statements` and `log_statements` too.

## Renaming metrics or metric attributes

**Processor**:
[transform processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

To rename a metric, set `metric.name`:

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    metric_statements:
      - set(metric.name, "system.cpu.usage_time") where metric.name == "system.cpu.usage"
```

<!-- prettier-ignore-end -->

To rename an attribute, copy its value to the new key and delete the old one.
This example renames `cluster_name` to `cluster-name` on the data points of
every metric:

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    metric_statements:
      - set(datapoint.attributes["cluster-name"], datapoint.attributes["cluster_name"]) where datapoint.attributes["cluster_name"] != nil
      - delete_key(datapoint.attributes, "cluster_name")
```

<!-- prettier-ignore-end -->

To rename many metrics or attributes at once with a regular expression, use
`replace_pattern` on `metric.name`, or `replace_all_patterns` on
`datapoint.attributes` with the `"key"` mode.

## Setting a span status

**Processor**:
[transform processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

Use the transform processor to set a span's status. The following example sets
the span status to `Ok` when the `http.response.status_code` attribute is 400:

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(span.status.code, STATUS_CODE_OK) where span.attributes["http.response.status_code"] == 400
```

<!-- prettier-ignore-end -->

You can also set a span's name from its attributes with `set(span.name, ...)` or
[`set_semconv_span_name`](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor#set_semconv_span_name),
or pull attributes out of a span name with
[`ExtractPatterns`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/ottlfuncs/README.md#extractpatterns)
and `merge_maps`. For more examples, see the
[transform processor examples](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor#examples).

## Enriching telemetry with resource attributes

**Processor**:
[resource detection processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/resourcedetectionprocessor)
and
[`k8s_attributes` processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor)

These processors add infrastructure metadata to telemetry, so you can tell when
a problem comes from the host, cloud, or cluster rather than the service itself.

The resource detection processor adds cloud and host information, such as the
cloud provider, region, and host name:

```yaml
processors:
  resource_detection/system:
    # Modify the list of detectors to match the cloud environment
    detectors: [env, system, gcp, ec2, azure]
    timeout: 2s
    override: false
```

The `k8s_attributes` processor adds Kubernetes metadata such as the pod, node,
and workload name. The Collector's pod needs
[read access to certain Kubernetes RBAC APIs](https://pkg.go.dev/github.com/open-telemetry/opentelemetry-collector-contrib/processor/k8sattributesprocessor#readme-role-based-access-control).
To use the default options, configure it with an empty block:

```yaml
processors:
  k8s_attributes/default:
```

## Learn more

- [OTTL getting started](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/pkg/ottl#getting-started)
  and the
  [language reference](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/LANGUAGE.md)
  explain paths, conditions, and syntax.
- The
  [OTTL function reference](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/ottlfuncs/README.md)
  lists the standard functions, available in most components that use OTTL.
- The
  [transform processor README](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)
  covers configuration, the processor's own functions, examples, and
  troubleshooting.
