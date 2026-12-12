---
title: Feature Flags
aliases:
  - feature_flags
  - scenarios
  - services/feature-flag
  - services/featureflagservice
cSpell:ignore: loadgenerator maxmemory noeviction OLJCESPC7Z valkey
---

The demo provides several feature flags that you can use to simulate different
scenarios. These flags are managed by [`flagd`](https://flagd.dev), a simple
feature flag service that supports [OpenFeature](https://openfeature.dev).

Flag values can be changed through the user interface provided at
<http://localhost:8080/feature> when running the demo. Changing the values
through this user interface will be reflected in the flagd service.

There are two options when it comes to changing the feature flags through the
user interface:

- **Basic View**: A user friendly view in which default variants (the same
  options that need to be changed when configuring through the raw file) can be
  selected and saved for each feature flag. Currently, the basic view does not
  support fractional targeting.

- **Advanced View**: A view in which the raw configuration JSON file is loaded
  and can be edited within the browser. The view provides the flexibility that
  comes with editing a raw JSON file, however it also provides schema checking
  to ensure that the JSON is valid and that the provided configuration values
  are correct.

## Implemented feature flags

| Feature Flag                    | Service(s)                | Description                                                                                                                                                                                                                                                                   |
| ------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adFailure`                     | Ad                        | Generate an error for `GetAds` 1/10th of the time                                                                                                                                                                                                                             |
| `adHighCpu`                     | Ad                        | Trigger high cpu load in the ad service. If you want to demo cpu throttling, set cpu resource limits                                                                                                                                                                          |
| `adManualGc`                    | Ad                        | Trigger full manual garbage collections in the ad service                                                                                                                                                                                                                     |
| `aiRunawayAgent`                | Agent                     | Nudges the agent to keep calling tools instead of finishing, simulating a runaway/looping agent.                                                                                                                                                                              |
| `aiSlowResponse`                | Agent                     | Delays the agent's LLM model call, simulating LLM provider latency degradation.                                                                                                                                                                                               |
| `cartFailure`                   | Cart                      | Send the selected percentage of `EmptyCart` calls to a failing cart store                                                                                                                                                                                                     |
| `cartMetricCardinalityOverflow` | Cart                      | Add the current trace ID to the `demo.cart.get_cart.latency` metric to trigger SDK metric cardinality overflow. View it in the Self-Observability dashboard.                                                                                                                  |
| `emailMemoryLeak`               | Email                     | Simulate a memory leak in the `email` service. The variant sets how much each confirmation email body is padded.                                                                                                                                                              |
| `emitRawPii`                    | Checkout, Payment         | Emit raw PII attributes (`user.email`, `demo.payment.card_number`, `demo.payment.card_cvv`) for the Collector redaction example. Not a failure scenario: Collector-side redaction always runs.                                                                                |
| `failedReadinessProbe`          | Cart                      | Force the readiness probe to fail with unhealthy status, simulating a pod "NotReady" condition. Applicable for Kubernetes deployments only.                                                                                                                                   |
| `imageSlowLoad`                 | Frontend                  | Utilizes envoy fault injection, produces a delay in loading of product images in the frontend. The variant sets the delay.                                                                                                                                                    |
| `intlShippingSlowdown`          | Shipping                  | Delay non-US shipping requests by the selected number of seconds, simulating overseas shipping latency. US addresses are unaffected.                                                                                                                                          |
| `kafkaConsumerDead`             | Fraud Detection           | Fraud-detection leaves the orders consumer group (unsubscribes and stops polling). Checkout continues producing, so consumer group empties and lag accumulates. Reversible by toggling the flag.                                                                              |
| `kafkaQueueProblems`            | Checkout, Fraud Detection | Throttle the fraud-detection consumer by sleeping N ms per record. Consumer drains slower than producer writes, causing lag to climb. Tune the per-record delay live from the flag. Checkout also re-sends each order message to Kafka as many extra times as the flag value. |
| `loadGeneratorFloodHomepage`    | Load Generator            | Flood the frontend with a large amount of requests. The variant sets how many homepage requests each simulated user sends per flood.                                                                                                                                          |
| `paymentFailure`                | Payment                   | Generate an error for the selected percentage of `charge` calls.                                                                                                                                                                                                              |
| `paymentUnreachable`            | Checkout                  | Use a bad address when calling the Payment service to make it seem like the Payment service is unavailable.                                                                                                                                                                   |
| `productCatalogFailure`         | Product Catalog           | Generate an error for `GetProduct` requests with product ID: `OLJCESPC7Z`                                                                                                                                                                                                     |
| `productCatalogLockContention`  | Product Catalog           | Simulate database lock contention by holding an `ACCESS EXCLUSIVE` lock on the `catalog.products` table, blocking other product catalog queries.                                                                                                                              |
| `recommendationCacheFailure`    | Recommendation            | Create a memory leak due to an exponentially growing cache. Roughly half of requests trigger growth.                                                                                                                                                                          |
| `valkeyMemoryPressure`          | Cart                      | Set Valkey's `maxmemory` just below its current usage with the `noeviction` policy, so cart writes fail with OOM errors. Turning the flag off restores Valkey's original `maxmemory` and eviction policy.                                                                     |
| `webInteractionSlowdown`        | Frontend                  | Make the Add To Cart click slow in the browser for a poor INP. A stand-in analytics tag does synchronous work in the click task. The variant sets the event queue size: `300k`, `600k`, `1200k`.                                                                              |

## Guided Debugging Scenario

The `recommendationCacheFailure` scenario has a
[dedicated walkthrough document](recommendation-cache/) to help understand how
you can debug memory leaks with OpenTelemetry.

## Feature Flag Architecture

Please see the [flagd documentation](https://flagd.dev) for more information on
how flagd works, and the [OpenFeature](https://openfeature.dev) website for more
information on how OpenFeature works, along with documentation for the
OpenFeature API.
