---
title: 'Modeling Security and Reliability with Shared OpenTelemetry Signals'
linkTitle: 'Shared signal model'
date: 2027-01-14
author: '[anarwal](https://github.com/anarwal)'
issue: https://github.com/open-telemetry/opentelemetry.io/issues/13161
sig: 'Collector SIG'
announcement:
  Reliability and security teams can query the same OpenTelemetry signals.
  Part three of our series covers a shared model for both teams, so they use
  the same names and attributes during an incident.
cSpell:ignore: anarwal
---

A service map shows which components talk to each other. In an incident you also
need to know what work passed through them, which decisions they made, and what
the user got back.

The
[first post in this series](/blog/2026/when-missing-telemetry-is-the-signal/)
covered how to notice when telemetry goes missing. The
[second post](/blog/2026/reliability-and-security-share-more-signals/) showed
reliability and security teams reading the same evidence in different ways. This
post is about the model under that evidence, so both teams query the same names
and follow the same relationships.

Each signal has its own job in that model. Resources say who produced the
telemetry. Trace context connects operations. Logs record decisions. Metrics
describe counts and rates.

## Start with a concrete topology

The example is the report service from the second post. An API accepts a request
and asks an authorization service whether to allow it. If the request is
allowed, the API puts a job on a queue. A worker picks up the job, queries a
database, and writes the report to storage. Later the user fetches the result
through a retrieval API.

```mermaid
flowchart LR
    client[Client] --> api[Report API]
    api --> authz[Authorization service]
    api --> queue[Queue]
    queue --> worker[Report worker]
    worker --> db[Database]
    worker --> storage[Report storage]
    storage --> retrieval[Retrieval API]
```

That's the application topology. Telemetry travels a different path. Each
instrumented service exports through its SDK and any Collectors you run, then on
to one or more backends. If that path breaks, the application topology can look
like it has holes in it even when the application is fine.

The queue and the storage belong in the model even if they don't emit
OpenTelemetry data. Spans from the API and the worker can describe the calls
they make to those systems. Those spans tell you what the caller saw. They don't
tell you what happened inside the queue or the storage.

## Give each producer a stable description

Set `service.name` explicitly. Add `service.namespace` if you need to tell
related systems apart, and add `service.version` and
`deployment.environment.name` when you have them. These all come from the
[resource](/docs/concepts/resources/) semantic conventions. For the worker, the
values might look like this.

```text
service.namespace = reporting
service.name = report-worker
service.version = 2.4.0
deployment.environment.name = production
```

Use the same values on every signal the worker sends. If traces say
`report-worker` and logs say `report_worker`, a query that joins them finds
nothing.

A resource describes the producer. A job ID or an authorization decision belongs
to one operation, so put it on the span or log record and leave it off the
resource.

Filter by environment in your backend when you need to. Setting
`deployment.environment.name` doesn't change how the resource conventions
identify a service.

## Model operations with existing conventions

If an instrumentation library exists for your HTTP, database, or messaging
client, use it. Libraries follow the
[semantic conventions](/docs/concepts/semantic-conventions/) for their version,
so each team doesn't have to invent its own attribute names. You can search the
[registry](/ecosystem/registry/) for libraries in your language, and the
[getting started guide for developers](/docs/getting-started/dev/) shows how to
set one up.

For synchronous calls, context propagation connects the caller's span to the
receiver's span. For queued work, the producer injects context into the message
metadata and the consumer extracts it. Check that this works with the producer
and consumer libraries you actually run.

Messaging takes more care. A worker may handle a batch of messages from several
producers, or a delayed job may start a new trace.
[Span links](/docs/concepts/signals/traces/#span-links) can record those
relationships when a single parent doesn't fit. The
[messaging conventions](/docs/specs/semconv/messaging/messaging-spans/) are
still in development, so check their status for the version you use before you
depend on specific fields.

A span link records that two operations are related. Some backends still show
linked traces separately, and sampling can keep one side and drop the other.

## Define a small application schema

Standard conventions don't know what a report workflow is. Add a few application
fields for that meaning. The `reporting.*` names below are custom examples for
this post. They aren't OpenTelemetry semantic conventions. Whatever names you
pick, document the allowed values and keep the list short.

| Custom field                       | What it records                            | Example values                           | Where it goes              |
| :--------------------------------- | :----------------------------------------- | :--------------------------------------- | :------------------------- |
| `reporting.workflow.name`          | The kind of workflow                       | `report_generation`                      | Spans, logs, some metrics  |
| `reporting.workflow.stage`         | The stage this component observed          | `admission`, `processing`, `publication` | Spans, logs, some metrics  |
| `reporting.workflow.outcome`       | The result at that stage's boundary        | `accepted`, `rejected`, `published`      | Logs, some metrics         |
| `reporting.authorization.decision` | The decision from the service that made it | `allow`, `deny`                          | Decision logs, counts      |
| `reporting.authorization.reason`   | A fixed category for that decision         | `policy`, `expired`, `unavailable`       | Decision logs, some counts |

If you need to rebuild a single workflow later, add a correlation ID that stays
the same across retries. An attempt ID is different because it changes on every
retry. Keep the correlation ID in protected logs or spans, and keep it out of
metric attributes.

These fields add meaning to the standard attributes. They don't authorize
anything. Set the decision field in the service that made the decision, and
don't copy a value that a caller sent you.

## Connect the signals on purpose

Count admissions and final outcomes with counters that use a few fixed
attributes, such as workflow name and outcome. When a count changes, traces can
show which operations were behind the change.

Emit decision logs while a span is active, if your logging setup supports it.
Then confirm that the exported records carry trace and span IDs, that the IDs
survive processing, and that your backend can query them. The
[logs overview](/docs/concepts/signals/logs/#opentelemetry-logs-for-applications)
explains how application logs pick up that context.

Don't put a trace ID on every metric point as an attribute, because that turns
each trace into its own time series. Where your SDK, exporter, and backend
support them, [exemplars](/docs/specs/otel/metrics/data-model/#exemplars) attach
trace references to a sample of measurements instead.

None of this brings back data you didn't keep. Write down your sampling,
filtering, and retention settings next to the schema.

## Look at the model from both sides

Say a report is slow. A reliability engineer can compare admission rate, queue
age, worker traces, and publication outcomes by `service.version`. That
separates slow admission from slow processing or late publication.

Now say a report request looks unexpected. A security engineer can start from
the recorded authorization decision, follow the operations connected to it, and
compare the action with the policy context in a protected record. Showing who
acted may still need separate identity or audit records.

Both views use the same service names and the same operation relationships. They
don't need the same dashboards, and neither team needs access to every record.

## Keep trust boundaries in the model

Trace context crosses trust boundaries. The
[context propagation security guidance](/docs/concepts/context-propagation/#security-best-practices)
says to be careful with context from external sources, and to ignore or sanitize
it when you don't trust the sender. A trace ID from a caller says nothing about
who the caller is.

[Baggage](/docs/concepts/signals/baggage/#baggage-security-considerations) has
no built in integrity check, and it can travel on to services you don't control.
Don't use it to authorize requests or to carry credentials. Baggage also doesn't
appear as a span, log, or metric attribute unless your code copies it there.

To start, draw your topology and write down a small schema. Then follow one
request through the API, queue, worker, and retrieval path. At each step, check
the resource values, the propagated context, the decision record, and the metric
attributes. You'll end up with a model both teams can read, plus a list of what
you still can't see.
