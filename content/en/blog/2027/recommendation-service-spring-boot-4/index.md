---
title:
  'Preserving telemetry when rewriting the recommendation service in Spring Boot
  4'
linkTitle: Preserving telemetry in a service rewrite
date: 2027-01-05
author: '[Aditya Reddy](https://github.com/adityareddy-dev)'
issue: 12100
sig: SIG Demo
cSpell:ignore: Aditya Costa
---

When I first started contributing to the OpenTelemetry Demo, I looked for
something tagged as a good first issue. I found
[issue #1368](https://github.com/open-telemetry/opentelemetry-demo/issues/1368)
asking to add a Spring Boot service with Micrometer tracing. Having worked with
Java and Spring in my day job and on previous teams, this seemed like a good way
to start. I assumed a good first issue would get me quick feedback.

Right after I opened
[PR #3966](https://github.com/open-telemetry/opentelemetry-demo/pull/3966),
deleting most of the old recommendation service, which was written in Python (it
turned out Demo maintainers would prefer to rewrite an existing service rather
than add a new one), I got a reply questioning whether we needed another Java
service at all. I was mostly confused. I thought a good first issue meant that
the direction was decided and ready for someone to just build. Instead, it
seemed like no one had fully decided.

I ended up falling down a rabbit hole reading up on how the project works and
how maintainers make decisions. But Juliano Costa jumped in later that day and
explained why we need a Spring service in the Demo. At the time the Demo had
four Python services and two JVM services (Ad in Java and Fraud Detection in
Kotlin), both running the OpenTelemetry Java agent, with zero Spring services
even though a huge chunk of Java teams use it. This explanation helped me push
through the first week.

Between opening my PR and getting it merged on October 13, five weeks and 13
commits later, the instrumentation changed three times. The only thing I kept
coming back to check was the trace of the old Python service.

## What the Python trace looked like

![Python recommendation trace showing the incoming RPC, get_product_list, and the catalog client and server spans](python-trace.png)

As you can see from the trace, `get_product_list` is a child of the incoming
recommendation RPC. The catalog client span is a child of that, and the catalog
server (which I didn't touch) continues to the catalog database span. That's how
we can tell where the latency went. Even if the name of the span is correct, it
still breaks the trace for debugging purposes if it is not under the correct
parent.

Assuming ten catalog products with one viewed product excluded from those ten,
and the cache failure flag off, both versions should record the following
attributes:

| Attribute                                | Python (expected) | Spring (expected) |
| ---------------------------------------- | ----------------- | ----------------- |
| `demo.product.count`                     | 10                | 10                |
| `demo.product.filtered.count`            | 9                 | 9                 |
| `demo.product.recommended.count`         | 5                 | 5                 |
| `demo.feature_flag.recommendation_cache` | `false`           | `false`           |

Since the five products returned are random, the product lists themselves will
never be the same. I ensured that the viewed product was not returned, and that
the number of products returned is correct.

## Three setups in five weeks

I started with Spring Boot's `spring-boot-starter-opentelemetry`, using a
`MeterRegistry` for the counter and Micrometer Tracing to create the
`get_product_list` span, as requested in the issue. About a week after I picked
up the issue, I pushed the first version.

Shortly after the review process started, I ran into the most frustrating part
of this PR: the service wouldn't even boot up on one of the reviewers' machines
(Linux), while it worked just fine on mine (Windows with WSL2). I had no way of
poking around on my side, so I asked for logs and waited. I checked back in a
few days later, and eventually they managed to boot the service and verify the
spans in Jaeger.

Then on September 23rd, the question of
[whether we should be using Micrometer](https://github.com/open-telemetry/opentelemetry-demo/pull/3966#issuecomment-5797579640)
in the Demo arose and one of the Java instrumentation approvers replied with a
one liner that we should use the recommended approach from OpenTelemetry,
linking to the [Spring Boot starter](/docs/zero-code/java/spring-boot-starter/)
page.

So on the same day, I switched to the starter, only to discover that gRPC spans
were all gone. This was because the
[out-of-the-box instrumentation](/docs/zero-code/java/spring-boot-starter/out-of-the-box-instrumentation/)
in version 2.31.1 didn't cover gRPC, so I had to add the
[OpenTelemetry gRPC library](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/v2.31.1/instrumentation/grpc-1.6/library/README.md)
and manually wire up its server and client interceptors.

Fast forward two weeks, and another reviewer
[points out](https://github.com/open-telemetry/opentelemetry-demo/pull/3966#issuecomment-6017929704)
a line from that same page: "The default choice for instrumenting Spring Boot
applications is the OpenTelemetry Java agent". So I rip out the starter and the
gRPC interceptors (since it's automatically done with the agent) and switch to
use the [OpenTelemetry Java agent](/docs/zero-code/java/agent/) via
`JAVA_TOOL_OPTIONS` like we did for the Ad service. This makes the previous
reviewer's approval point to code that no longer exists.

Because I had both images ready on October 7, I was able to run them back to
back on a minimal stack and
[post the numbers](https://github.com/open-telemetry/opentelemetry-demo/pull/3966#issuecomment-6042864944)
(since memory was raised early in the review): ~305 MiB for the starter, ~380
MiB of the 500 MiB container limit when under load for the agent.

On October 8, the Demo maintainer
[asked me to hold](https://github.com/open-telemetry/opentelemetry-demo/pull/3966#issuecomment-6058694428).
Eventually the Demo maintainer and Java approvers decided to go with the
starter, and I switched back (without pushback, even though I really felt like I
was going in circles at that point). The Demo project already uses the Java
agent so a large part of the reason we had a Spring service here was to show off
the starter.

Of the 13 commits in this PR, a large chunk are just me merging `main` and
wondering if this PR would ever land while I waited for the next round of
feedback.

Until I saw a comment from one of the Java approvers, I was only thinking about
how to "port" the Python service. Seeing that they were
[okay with the starter as long as we make it clear that it isn't the default recommendation](https://github.com/open-telemetry/opentelemetry-demo/pull/3966#issuecomment-6066087816),
that completely changed how I viewed this whole thread. It didn't occur to me
that people would just copy the code in this repository into their own app
without reading the PR discussion (but they do, and AI tools do too).

The agent is the default because it provides a lot more instrumentation out of
the box. If that doesn't fit your needs (e.g. you have a native image, or you
are in an environment that already has another agent attached, or you need to
minimize startup overhead), then the starter is an option. Running ~75 MiB
lighter in my minimal-stack test, helping fit the Demo's 500 MiB container
budget, was a nice plus.

This service is a second way to instrument Java (using the starter). I've
updated the README and changelog to make it clear that the Java agent is the
default way at the top of the page.

## Wiring the gRPC spans back in

The `OpenTelemetry` bean is exposed by the starter, but it will not
automatically attach to a Spring gRPC server or client channel. As demonstrated
in the [recommendation service](/docs/demo/services/recommendation/#grpc-spans),
a `GrpcTelemetry` object is created from the `OpenTelemetry` bean and is used to
register server and client interceptors with the `@GlobalServerInterceptor` and
`@GlobalClientInterceptor` annotations. The server interceptor starts a new span
from the incoming gRPC call context. The client interceptor creates a span for
the outgoing call to the catalog and propagates the context along.

In the
[recommendation service](/docs/demo/services/recommendation/#create-new-spans),
a new span is created for `get_product_list` and made current while fetching
products. This results in the catalog client span being a child of the
`get_product_list` span.

For more information, see the
[Java API documentation](/docs/languages/java/api/#span) on the span and context
API.

## Checking the Spring trace

![Spring recommendation trace showing the same incoming RPC, get_product_list, and catalog parent-child relationships](java-trace.png)

Jaeger shows the expected span chain of five spans (recommendation server ->
`get_product_list` -> catalog client -> catalog server -> catalog database) with
the expected attributes set as defined in the table. Because these are two
single requests, they don't tell you anything about performance. Two small
differences show up across the languages:

1. The old Python instrumentation added a `/` prefix to the RPC span names,
   which the Java library does not do.

2. The Java library emits the older `rpc.system` attribute while the catalog
   service emits `rpc.system.name`, so you need to be prepared to query both.

## The behavior behind the signals

The API route in the frontend does something weird where it sends the product
IDs as a comma-separated query string to the gRPC client but as if it was an
array, so the Python code would receive a list of characters. The Python code
then joins these characters and splits by commas.

I decided to support both formats in the Spring code to avoid breaking any
downstream functionality, otherwise it might recommend the product that is
already on screen.

Also I decided to keep the behavior of the `demo.recommendation.requests`
counter with `recommendation.type=catalog` which adds the number of
recommendations that are returned in each call instead of incrementing by 1 per
request (e.g. add 5 instead of 1 if 5 products are returned) to avoid breaking
existing dashboards.

When you set the `recommendationCacheFailure` flag, this is an intentional
failure scenario where the service will add the catalog IDs to the cache on a
cache miss, then copy 1/4 of that cache back into itself, causing it to use more
and more memory until the container reaches its memory limit and restarts.
Because the service deduplicates the IDs and will still return up to 5, the
responses will seem normal.

I've ported this memory leak over, so `demo.recommendation.cache_hit` and
`demo.product.count` will function as they did before. You can check out the
full setup of the service in the
[recommendation service docs](/docs/demo/services/recommendation/) or check out
the traces in Jaeger (if running the Demo locally).

## If it's your first contribution

After this PR merged on October 13, I thanked everyone on the thread, including
the person who questioned on day one whether we even needed another Java service
for the Demo. When combined with the feedback later from the Java approvers,
this is a big reason why we have an explanation in the README today for both why
this service exists and why it uses the starter.

If you're making your first contribution to open source and you're met with a
bunch of people going in different directions regarding the recommended path
forward, or people questioning whether you should be making the change in the
first place, don't panic. You didn't necessarily mess up. What you need to do is
figure out what behavior needs to remain constant (for me it was the trace) and
make sure to keep verifying against it.

[Join a SIG Call](https://groups.google.com/a/opentelemetry.io/g/calendar-demo-app)
· [`#otel-community-demo`](https://cloud-native.slack.com/archives/C03B4CWV4DA)
