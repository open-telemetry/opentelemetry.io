---
title: Designing instrumentation to detect missing telemetry
linkTitle: Detecting missing telemetry
description:
  Instrument application workflows to distinguish expected quiet periods from
  missing work or telemetry.
weight: 30
---

When telemetry you expected doesn't show up, there are a few possible
explanations:

- No work happened, so there was nothing to record.
- Work started but stopped before it reached an instrumented step.
- The work ran and was recorded, but the telemetry never reached your backend.

An empty query alone doesn't distinguish these cases. Expectations about when
work should happen give you a starting point. Instrumentation at the workflow's
boundaries then helps you check how far that work progressed.

Consider a service that processes files. A caller uploads a file, the service
queues it, and a worker processes it. The examples below follow that file from
acceptance to a result the caller can retrieve.

## Define expected activity

Whether a quiet period is a problem depends on the application. A scheduled job
has a known start time and an expected completion window. A service driven by
requests might have no work overnight, while a deployment or planned maintenance
can explain a gap at another time. Those expectations determine when an empty
query is worth investigating.

For the file service, completion means the caller can read the result from its
destination. A successful upload or a finished computation is an earlier
milestone. This leaves two delays to document separately.

- The time from accepting a file to making its result available to the caller.
- The time for telemetry about that work to become queryable in the backend.

A slow worker affects the first delay. A delayed telemetry export affects the
second. Using one window for both can make it harder to tell which path needs
attention.

OpenTelemetry records and exports signals, but it doesn't know what you expect.
Missing-data alerts and their evaluation windows are set up in your monitoring
system, using the expectations above.

## Count workflow milestones

Workflow counters provide an aggregate view of progress. With
[code-based instrumentation](https://opentelemetry.io/docs/concepts/instrumentation/code-based), the application increments one
counter when it accepts an item and another when that item reaches a final
outcome. The count of items still in progress includes queued work and anything
waiting for a retry.

These measurements need to cover the same set of jobs. For example, the queue
can report waiting jobs while workers report their own active jobs. Adding
several workers' observations of the same shared queue would count those jobs
more than once. An
[observable UpDownCounter](https://opentelemetry.io/docs/concepts/signals/metrics/#metric-instruments)
fits existing counts that can be added across instances. An observable gauge can
report a shared total, provided queries avoid adding repeated observations of
that total.

In this example, a file rejected at upload never entered the workflow, so it
isn't counted. A file that was accepted and then failed validation did enter, so
it counts as accepted with an unsuccessful outcome. Cancellation and expiry are
unsuccessful outcomes too, if the service supports them. Each item is counted
once when it's accepted and once when it finishes.

Over any interval, the counts for a workflow should balance:

```text
in progress at start + accepted during interval
  = completed during interval + ended unsuccessfully during interval
    + in progress at end
```

For example, suppose 10 files are in progress at the start and 100 are accepted
during the interval. If 92 complete and 3 end unsuccessfully, 15 should still be
in progress at the end.

A few workflow behaviors need explicit counting rules.

- **Retries.** A retry is another attempt at the same item, not a new item. It
  doesn't add another acceptance, and the final outcome is recorded only when
  the item succeeds or no further attempts remain.
- **Duplicate deliveries.** Deduplication keeps a repeated queue message from
  being counted as new work or producing a second final outcome.
- **Fan-out.** When one input produces several outputs, separate output counters
  keep those measurements distinct from the input count.

Checking the balance requires each counter's increase over the interval and the
in-progress count at both ends. For cumulative counters, the backend's
calculation of interval increases must account for resets after process
restarts. A rate measures items per unit of time, so it must be converted to an
interval count before it can be used in this equation.

Collection delays can cause a temporary mismatch while recent samples are still
arriving. Jobs can also change state between measurements. Allowing for the
documented observation delay helps separate these timing effects from a
sustained mismatch that needs investigation.

Even with those allowances, metrics provide an approximate check. A process can
fail between updating application state and incrementing a counter, or before an
increment is exported. Accounting for a counter reset cannot recover
measurements that were never observed. The application's own retained records
are the place to investigate when the counts disagree or an exact answer is
needed.

Keep metric attributes to a small, fixed set of values, such as workflow type or
outcome. File identifiers and trace IDs don't belong in metric attributes. See
[metric cardinality limits](https://opentelemetry.io/docs/concepts/signals/metrics/#cardinality-limits)
for what happens to queries when there are too many attribute combinations.

## Use traces and logs to investigate gaps

When counters show a gap, available traces and logs can help locate it. Spans
around upload, queueing, processing, and writing the result show the steps that
were observed. [Context propagation](https://opentelemetry.io/docs/concepts/context-propagation)
connects those steps across services. For queued work, the context travels with
the message. A worker that starts a separate trace can use
[span links](https://opentelemetry.io/docs/concepts/signals/traces/#span-links) to preserve the
connection to the request that caused it.

Trace context in logs lets you correlate available records for an affected item.
An application identifier, such as a file ID, can also connect those logs to
application state when your data handling policy permits recording it. The
guidance on [handling sensitive data](https://opentelemetry.io/docs/security/handling-sensitive-data)
applies to identifiers and payload details recorded for this purpose.

A missing span doesn't mean the step didn't run.
[Sampling](https://opentelemetry.io/docs/concepts/sampling) or filtering might have dropped it. That's
why updates to workflow counters need to be independent of trace sampling.
Retained application records can provide additional evidence, but they might not
describe every intermediate step.

## Test the workflow end to end

An end to end test sends a file through the service and checks that its result
can be read at the destination within the expected window. The test's telemetry
has a separate arrival window to check. Test data and, where needed, an isolated
destination help avoid affecting real users.

The result of a synthetic test depends on which path it exercises and what
evidence the check expects.

- If a check depends on a particular telemetry record, the configured sampling
  and filtering policies need to retain it. Otherwise its absence could be an
  expected collection decision.
- A passing test covers the route it takes. It doesn't show that all application
  work is being observed.
- Sending test data straight to a Collector checks the pipeline from the
  Collector onward, but not whether your application emits telemetry when real
  work runs.
- Data in the Collector's debug exporter confirms that it reached that point in
  the pipeline. It doesn't establish that an SDK produced it or that the
  production backend received it.

For more on debugging the Collector side, see the
[pipeline troubleshooting checklist](https://opentelemetry.io/docs/collector/troubleshooting/#checklist-for-debugging-complex-pipelines).

## Monitor the telemetry pipeline

The telemetry pipeline can fail even while the application is processing work
normally. Its health needs a separate set of checks.

- Collector [data flow](https://opentelemetry.io/docs/collector/internal-telemetry/#data-flow), along
  with its queue and export failure metrics.
- Whether those metrics themselves keep arriving. An observation path that
  doesn't depend on the application's telemetry pipeline can keep reporting when
  that pipeline fails.
- Whether expected data can be queried in the backend. A healthy Collector and a
  successful export don't guarantee that a record was stored or made queryable.

For an overview of these patterns, see
[When Missing Telemetry Is the Signal](https://opentelemetry.io/blog/2026/when-missing-telemetry-is-the-signal).
