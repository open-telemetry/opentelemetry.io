---
title: Specification for the reference application
linkTitle: Reference App Spec
description:
  This document contains the specification for the reference application that is
  used across the Getting Started guide
toc_hide: true
cspell:ignore: uninstrumented rolldice
---

The purpose of the reference application is to have a standardized sample
application that can be implemented in all languages for which an OpenTelemetry
SDK exists.

## General requirements

- Implementations of the Reference App are owned by language SIGs implementing
  the OpenTelemetry APIs and SDKs. This ensures that the application follows
  best practices of the language's ecosystem and we can provide a blueprint for
  how an application should be instrumented.
- There must be an uninstrumented and instrumented version of the application.
  This will be used in the "Getting Started" guide on opentelemetry.io to go
  from an app without OpenTelemetry to one which is fully instrumented.
- There must be a language-specific CI action that verifies the application
  builds and runs in both versions.
- The application must be runnable from a command line interface.
- There must be a Dockerfile to run the application within a containerized
  environment.
- The application must run standing alone. In other words, it cannot take hard
  dependencies on any other content of the repository enclosing it. This allows
  users to copy the code into their own project without untangling the
  dependency management.

## Service requirements

- The application must listen at port 8080 for HTTP requests by default. The
  port should be configurable via the environment variable APPLICATION_PORT.
- For handling the HTTP requests, a library should be used for which an
  instrumentation library is available.

### Roll dice

The application must provide `GET /rolldice` and may also support
`POST /rolldice`.

The optional `rolls` query parameter defaults to `1` when omitted. When present,
it must appear exactly once. Its decoded value must consist of one or more ASCII
digits (`0` through `9`) and represent a decimal integer from `1` through
`1000`, inclusive. Leading zeros are allowed.

- For a valid count, return HTTP `200` with a JSON number from `1` through `6`
  for one roll, or an array containing one such number per roll for multiple
  rolls.
- For an invalid `rolls` parameter, return HTTP `400` with this JSON body.

  ```json
  {
    "status": "error",
    "message": "Parameter rolls must be an integer from 1 to 1000"
  }
  ```

The endpoint may also accept an optional `player` query parameter.

### Simulated failure

The application must provide `GET /fail`. This endpoint must call a separate
library operation that deliberately fails, then return HTTP `500` with an empty
body. Use this endpoint to demonstrate how OpenTelemetry reports a server
failure. The failure operation is independent of dice rolling and its metrics.

### Logging and code structure

- The application must output the following log lines:
  - an INFO-level message for each HTTP request with a status code `<400`
  - a WARN-level message for each HTTP request with a status code between `400`
    and `499`, including the message which will be sent in the JSON result
  - an ERROR-level message for each HTTP request with a status code above `499`
  - for each successful roll request, a DEBUG-level message with the rolled
    numbers and the value of `player`, or `anonymous player` if the request
    omits `player`. The log lines will be used to add a log bridge during
    instrumentation to demonstrate how OpenTelemetry can connect to existing
    logging frameworks.
- The code of the application must be split into two files:
  - an `app` file that contains the handling of the HTTP requests
  - a `library` file that contains the roll dice function and the simulated
    failure operation. The names of those files should be idiomatic within the
    implementing language, like `app.js` and `roll-the-dice.js`. The important
    point is that by separating the two, the code demonstrates that the
    `library` only takes dependency on the API and all the SDK code is
    initialized in the `app` code.
- The `app` must apply the default and validate `rolls` before passing the count
  to the `library`.
- The `library` should have an outer function that rolls the dice. The outer
  function does the following depending on the value of `rolls`:
  - `rolls == 1`: Run the inner function once and return the value.
  - `rolls > 1`: Run a loop which calls the inner function `rolls` time and
    return the results in an array.
- The inner function of `library` is creating the random number between 1 and 6
  and returns that value.

## Instrumentation requirements

- If possible, the initialization for the OpenTelemetry SDK should be contained
  in a separate file and imported within the `app` file. Otherwise, it should be
  part of the `app` file.
- Common resource detectors should be loaded in the initialization, e.g. for
  `process`, `container`, `os`, ...
- The "lib" file must depend only on the OpenTelemetry API.
- The `service.*` attributes should be added via environment variables
  (`OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES`).
- Other `resource detectors` should be added to the initialization of the SDK.
- For exporting telemetry the application should use an exporter for
  `stdout`/`console` and `otlp`.
- There should be an option to enable diagnostic logging for the OpenTelemetry
  components, if implemented ideally via `OTEL_LOG_LEVEL`.
- There should be a way to add the instrumentation library for the used HTTP
  library. This instrumentation library should use the stable semantic
  conventions for HTTP. Prefer a library with a coverage for most signals,
  ideally they have traces and metrics.
- If no HTTP instrumentation library is available, manually add an HTTP server
  span and HTTP metrics to each endpoint handler in `app`.
- There should be a log bridge for the used logging mechanism such that all logs
  are automatically collected and exported.
- There should be a span created for the outer function in `library`. The span
  tracks the time of the function. It records the exception if thrown. It adds
  attributes to the span like the value of `rolls`, `code.*`, ...
- There should be a span created for the inner function in `library`. The span
  tracks the time of the function. It adds the random number it generated as an
  attribute to the span.
- The instrumented application should create a span for the simulated failure
  operation, record the error on that span, and set its status to `Error`.
- In the `library` file the following metrics should be created:
  - a counter for the calls of the outer function
  - a histogram for the distribution of the outcomes (1-6)
  - a gauge for the last value of `rolls`
