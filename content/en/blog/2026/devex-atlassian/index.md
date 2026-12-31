---
title:
  'How Atlassian Deploys the OpenTelemetry Collector at Scale: Custom
  Distributions, Trillions of Spans, and the Lessons Learned'
linkTitle: 'How Atlassian deploys the OTel Collector'
date: 2026-12-28
author: >-
  [Vidhya Divakar](https://github.com/VidhyaDivakar) (community), [Juliano
  Costa](https://github.com/julianocosta89) (Dash0), [Johanna
  Öjeling](https://github.com/johannaojeling) (community), [Jordan
  Bertasso](https://github.com/jordanbertasso) (Atlassian), [James
  Moessis](https://github.com/jamesmoessis) (Atlassian)
issue: 11373
sig: Developer Experience SIG
cSpell:ignore: Moessis Bertasso Öjeling Vidhya FedRAMP statsd
---

Since 2025, the OpenTelemetry Developer Experience SIG has interviewed
engineering teams running the OpenTelemetry Collector in production, surfacing
real-world lessons from the field. This time, the story comes from Atlassian,
the company behind Jira, Confluence, and Trello, one of the largest
organizations the series has featured.

What makes Atlassian's story instructive is the depth of investment: the team
compiles its own collector distributions, runs hundreds of thousands of
collectors across its fleet, processes trillions of spans per week, and has
built roughly 30–40 custom components into its pipeline. This isn't a standard
deployment; it's a purpose-built observability platform shaped by years of
production experience.

The interview centers on [James Moessis](https://github.com/jamesmoessis), a former Software Developer on one of
Atlassian's Observability Platform teams, where he was responsible for collector
infrastructure, metrics pipelines, and service instrumentation.

## Organization structure

Atlassian runs multiple observability teams, and this story features one of the
Observability Platform teams. Its ownership runs end-to-end: service
instrumentation, the per-host sidecar collector layer, the processing pipeline,
and the backends where traces and metrics are stored.

The instrumentation is "pre-collector" work, which means configuring telemetry
before it reaches the collector, as a form of auto-instrumentation at the
platform level. Tying it all together is an internal observability configuration
layer, similar to how Spring Boot handles service configuration. It encodes
Atlassian's conventions for libraries, standards, scaling, and integration
patterns, so the telemetry stays consistently shaped across the stack.

## Architecture - application Layer, infrastructure, pipeline

![Atlassian Telemetry Pipeline Architecture](telemetry-pipeline-architecture.png)

Telemetry at Atlassian starts at the service layer, where an internal
observability configuration layer sits on top of auto-instrumentation,
standardizing telemetry, handling context propagation, and applying
environment-specific configuration so teams need no manual setup. From there, it
reaches a node-local collector sidecar pair running on Micros, Atlassian's
AWS-based IaaS platform. At scale, this means hundreds of thousands of collector
pairs across the fleet. Note: For more info on Atlassian’s micros, check out
[this article](https://www.atlassian.com/blog/development/why-atlassian-uses-an-internal-paas-to-regulate-aws-access).
For traces, spans flow into a two-stage load-balancing layer: the first stage
distributes by Trace ID so a trace's spans stay together, and the second stage,
a Kubernetes StatefulSet, holds them in memory, applies sampling policies, and
exports selected traces to the backend. Metrics follow a separate path, through
a dedicated processing distribution and an aggregation StatefulSet, before
reaching the metrics backend. The whole system is built from six collector
distributions compiled from an internal monorepo, each a purpose-built binary
with its own receivers, processors, exporters, connectors, and extensions,
deployable and updatable independently to keep things manageable at this scale.

## Custom collector distributions

Atlassian started building its collector infrastructure before the OpenTelemetry
Collector Builder (OCB) was available. By the time OCB was released, the team
already had an internal build system that could create and compile collector
distributions.

As James quotes,

> "We started doing this before OCB existed. It's a robust system, pretty easy
> to create a new distribution. I think of a distribution as a list of
> components, essentially a main.go: here's everything to compile in. We didn't
> feel the need to switch to OCB because our own system already works well,
> although it does look like it makes things a bit easier for people."

The team is now trying OCB for some new distributions, but much of their
existing setup continues to use the internal system they built over the years.

## Instrumentation - pre-collector layer

For services running on Spring Boot, Atlassian has built an internal
observability configuration layer on top of auto-instrumentation. Rather than
expecting each service team to configure their own telemetry settings, this
layer encodes all of Atlassian's internal conventions: which libraries to
instrument, what metric naming standards to follow, how to apply context
propagation, and how to size telemetry at different scales.

The goal is to make observability almost effortless for developers. Once
enabled, telemetry is collected and sent without additional setup. The
configuration layer already knows which libraries to instrument and how
telemetry should be generated.

The layer also adapts to different deployment environments. Since Atlassian runs
services in both FedRAMP and commercial environments, it automatically applies
the appropriate configuration based on where the service is deployed. In
addition, attributes are applied in two stages. Application-level attributes,
such as HTTP response attributes, are set by the instrumentation extensions
themselves. These override Spring Boot's default conventions so telemetry
follows OpenTelemetry semantic conventions, keeping it consistent across
languages. Atlassian provides equivalent extensions for Go and Node as well.
Once the telemetry reaches the sidecar collector, a custom processor reads
platform environment variables and adds resource-level attributes, like the
deployment environment and service name.

## Collector Architecture

### Sidecar architecture - two collectors per host

Each node in Atlassian's infrastructure runs two collector sidecars for
observability.

**Application data sidecar:** This collector runs on the same node as the
microservice container and receives both traces and application metrics from it.
It accepts traces over OTLP for newer services and Zipkin for older ones, and
metrics over OTLP and StatsD. After receiving the data, it performs initial
filtering, applies standard resource attributes using an environment-aware
processor, and forwards everything to the appropriate pipeline.

**Host metrics sidecar:** This collector gathers host-level infrastructure
metrics such as CPU, memory, disk, network, and other platform-specific metrics.
It requires elevated privileges because it accesses the Docker socket to collect
accurate node-level information.

The application sidecar and host metrics sidecar are deployed separately for two
reasons.

**Security:** The host metrics collector runs with elevated privileges. Keeping
it separate reduces the risk of exposing those privileges if a vulnerability
exists in the tracing collector or its OTLP receiver. Since application
containers communicate only with the tracing collector, the privileged host
metrics collector is isolated from direct application traffic.

**Independent management:** Atlassian has separate teams managing tracing and
host metrics. Running two collectors allows each team to configure, release, and
update its collector independently without affecting the other.

A collector distribution, in the team's own framing, is essentially a list of
components, comparable to a main.go file listing everything to compile in.
That's what makes spinning up a new one straightforward, and across the fleet
the team draws on roughly 30 to 40 custom components to build them
(the [Atlassian Sampling Processor](https://github.com/atlassian-labs/atlassian-sampling-processor) is an
example of Atlassian's custom component). Here's how that plays out across their
six production distributions:

### The collector pipeline: from sidecar to backend

After the per-node sidecar collectors receive and perform initial processing on
telemetry, the data is forwarded to a shared processing pipeline. This is where
the main telemetry processing takes place, including sampling, aggregation,
routing, and exporting data to the backends.

For traces, telemetry passes through two main stages after leaving the
application sidecar.

**Stage 1 – load balancing:** The application sidecar forwards spans to a
load-balancing exporter. Its purpose is to route all spans with the same Trace
ID to the same downstream collector, which is required for tail sampling.
Atlassian uses a static resolver for this routing.

**Stage 2 – tail sampling:** Tail sampling is implemented in two layers. The
first layer distributes spans based on Trace ID so that all spans belonging to a
trace reach the same collector instance. The second layer is a stateful
Kubernetes StatefulSet running Atlassian's custom tail sampler. Unlike the
original contrib tail sampler, it doesn't wait for a set number of spans. It
evaluates the sampling policies as spans arrive and decides early whenever it
can, then exports the selected traces to the tracing backend. When it can't
decide yet, spans stay cached until it can. The trade-off is that policies can't
consider the whole trace. They see the newly arrived spans, plus running totals
such as span count and duration.

If a tail sampling pod is shutting down, any traces still held in memory are
flushed back to the load-balancing layer. The load balancer then redistributes
those traces to another available tail sampling collector, reducing the chance
of losing in-flight traces.

Metrics follow a separate pipeline. After leaving the application sidecar,
metric data passes through a dedicated metrics processing distribution and then
an aggregation StatefulSet, where Atlassian's custom aggregation algorithm is
applied before the data is exported to the metrics backend.

![Atlassian Traces & Metrics Dual-Lane Pipeline diagram](traces-metrics-dual-lane-pipeline.png)

### Tail sampling at scale: why spans can't be dropped

Tail sampling is memory-hungry: the collector must hold every span of a trace
until enough arrives to decide. At trillions of spans per week, that means large
StatefulSet pods holding roughly 10 GB of trace data each.

Dropped spans are a reliability problem, not a cosmetic one. One missing span
breaks the trace and erodes trust; a dropped span can silently kill a "keep"
decision, so an error-flagged trace vanishes entirely from observability; and
Atlassian's support team relies on traces to diagnose tickets, so a missing
trace becomes a missing answer. The team holds an explicit SLO for spans
traversing the pipeline.

That bar drives shutdown design. Rather than persist trace state to disk,
Atlassian re-exports it back through the pipeline on shutdown: a routing
connector forwards it to the load-balancing exporter, which redistributes it to
the remaining pods to finish sampling. Since StatefulSet pods roll one at a
time, only one pod flushes at once. The processor must finish flushing before
the receiver shuts down, or there's no pipeline left to send it through.

![Atlassian tail sampling architecture](tail-sampling-architecture.png)

### Custom components: 30–40 bespoke integrations

Atlassian ships around 30–40 custom components in its collector distributions.
They cover requirements the upstream OpenTelemetry Collector doesn't support, or
doesn't handle the way Atlassian's infrastructure needs. All of this depends on
the collector's extensible component model, which lets teams build their own
processors, exporters, connectors, and extensions and package them into a custom
distribution.

The key components:

- **Environment-Aware processor:** Reads platform-specific environment variables
  from Atlassian's Micros platform and maps them to OpenTelemetry semantic
  conventions. When a service is deployed, it detects the environment and sets
  resource attributes like environment and service name, so teams don't have to
  configure them by hand.
- **Custom configuration providers:** Different environments need different
  collector configurations. A FedRAMP environment, for example, doesn't use the
  same config as a standard commercial one. Instead of one static YAML file, the
  provider detects where the collector is running and loads the matching
  configuration.
- **Atlassian sampling processor:** A custom tail sampling processor, since
  open-sourced for the OpenTelemetry community.
- **Feature gate extension:** Lets an external feature flag system change
  collector behavior at runtime, with no YAML edit, no build, and no redeploy.
  This matters because StatefulSet rollouts are slow on purpose: they replace
  one pod at a time across a large fleet. That's fine normally, but too slow
  when a traffic spike calls for an immediate cut to the sampling rate. With the
  extension, the team can lower the default probabilistic sampling rate on the
  fly to take pressure off the pipeline. It's built on the collector's
  configuration extension interface, which many organizations haven't started
  using yet but which gives a lot of operational flexibility at scale.

Two upstream features also carried a lot of weight:

- **Routing connector:** The core of the flush-back-through-pipeline approach.
  It routes telemetry based on conditions, including sending the flushed state
  of a pod that's shutting down back through the active pipeline. Without
  built-in routing, doing this cleanly would have been much harder.
- **OTLP + Zipkin receivers:** Running both receivers in the tracing sidecar let
  services migrate one at a time, instead of forcing thousands of services to
  switch over at once.

## Lessons and pain points

At Atlassian's scale, the hardest problems were operational, and most of them
centered on the load-balancing exporter. If even one sub-exporter fails, the
whole batch is reported as failed, so internal metrics overstate how many spans
were dropped. Atlassian works around this by routing the collector's internal
metrics through a separate pipeline that recalculates each exporter's real
health. The Kubernetes resolver brought its own problem: when a pod is replaced,
telemetry still queued for it can be lost. The team uses a static resolver with
a fixed set of backend pods instead, trading autoscaling for loss-free routing.
They also tune exporter queue sizes per workload rather than relying on
defaults.

Batching was harder than it looks. Batches based on span count can differ widely
in payload size, which makes memory limits and queue sizes difficult to plan.
The Collector now supports batching at the exporter level by
[payload size](https://opentelemetry.io/blog/2026/collector-batching-migration/#integrated-exporter-level-queue-and-batch-behavior)
instead of span count, and Atlassian is beginning to adopt it. The batches are
more predictable, which makes it easier to configure queue sizes, set memory
limits, and plan downstream capacity.

Collector metrics were the third pain point. They are all-or-nothing, which
becomes costly when application sidecars run on more than 100,000 hosts.
Atlassian sends them through a separate pipeline with a filter processor that
removes what it doesn't need. Because metric names can change between versions,
integration tests also catch breakage in dashboards and alerts before an upgrade
reaches production.

## Advice for teams building large-scale opentelemetry deployments

A few practical recommendations from the team's experience operating
OpenTelemetry at this scale:

- **Size exporter queues deliberately.** Too small drops spans during brief
  outages; too large risks OOM failures.
- **Use a static resolver for the load-balancing exporter** when data
  consistency matters more than pod autoscaling.
- **Know the shutdown sequence.** Processors stop before receivers, so any flush
  logic must finish before the receiver closes.
- **Flush in-memory state through the pipeline, not to disk.** It reuses
  existing queues and retries instead of managing persistent volumes.
- **Add integration tests for the metrics pipeline.** Collector upgrades can
  silently rename metrics and break dashboards.
- **Batch by payload size, not span count.** Fixed-span-count batches vary
  wildly in size; batching by payload makes queue and memory planning
  predictable, a newer Collector capability Atlassian is adopting.

## What’s next

Atlassian's story shows what it takes to run the OpenTelemetry Collector
reliably at very large scale, and how many of those lessons carry over to
smaller deployments.

This case study is part of the OpenTelemetry Developer Experience SIG interview
series, which documents real-world collector deployments across the community.
Stay tuned for more stories from organizations of different sizes, each with its
own challenges and solutions.

Have your own OpenTelemetry Collector story to share? Join us in the CNCF
[#otel-devex](https://cloud-native.slack.com/archives/C01S42U83B2) Slack
channel. We'd love to hear how you're using OpenTelemetry in production and how
we can keep improving the developer experience.
