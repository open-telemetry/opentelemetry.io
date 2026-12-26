---
title: Chatbot Service
linkTitle: Chatbot
cSpell:ignore: gradio httpx
---

This service provides the chat interface for the demo's AI assistant. It serves
a [Gradio](https://www.gradio.app/) web UI, forwards each user message to the
[Agent service](../agent/) over HTTP, and renders the reply. It is exposed
through the frontend proxy at `/chatbot`.

[Chatbot service source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/chatbot/)

## Instrumentation libraries

This service is not started through the `opentelemetry-instrument` wrapper. The
`Dockerfile` runs the script directly, and instrumentation is set up in code:

```dockerfile
CMD ["python", "run.py"]
```

Unlike the [Agent](../agent/) and [MCP](../mcp/) services, this service uses the
OpenTelemetry SDK directly rather than the Traceloop SDK. Two HTTP client
instrumentation libraries are enabled:

```python
RequestsInstrumentor().instrument()
HTTPXClientInstrumentor().instrument()
```

The call to the agent is made with `requests`, so
`opentelemetry-instrumentation-requests` produces the client span for it and
injects the trace context into the outgoing request. This is what links the chat
interface to the agent, and in turn to the LLM and tool calls the agent makes.

Gradio serves the web UI with FastAPI, whose built-in telemetry uses the global
tracer provider configured above, so incoming browser requests produce server
spans. User messages, however, are processed by Gradio's queue workers outside
those request spans, so each query starts its own trace at the outbound call to
the agent.

Gradio starts its queue workers while handling its `startup-events` request. To
keep those workers from inheriting that request's trace context, which would put
every later query in the same trace, the service excludes that request from
FastAPI telemetry:

```python
def exclude_startup_events_telemetry(scope):
    path = scope.get("path", "").rstrip("/")
    return scope.get("type") == "http" and path.endswith(
        "/gradio_api/startup-events"
    )
```

```python
app_kwargs={
    "telemetry": {
        "exclude": exclude_startup_events_telemetry,
    }
},
```

## Traces

### Initializing Tracing

Telemetry is configured explicitly in `_configure_telemetry`, which `run.py`
calls when the module loads. After setting up metrics (see
[Initializing Metrics](#initializing-metrics)), the code creates a tracer
provider, adds a batch span processor with an OTLP exporter, and registers the
provider globally so that the instrumentation libraries use it:

```python
tracer_provider = TracerProvider(meter_provider=meter_provider)
tracer_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))
trace.set_tracer_provider(tracer_provider)

RequestsInstrumentor().instrument()
HTTPXClientInstrumentor().instrument()
```

The tracer provider is given the service's meter provider so that the SDK's own
span metrics are recorded through it (see [Metrics](#metrics)).

The exporters are imported from `opentelemetry.exporter.otlp.proto.http`, so
this service exports over OTLP/HTTP. Docker Compose passes through the default
`OTEL_EXPORTER_OTLP_ENDPOINT` from `.env`, which points at the OpenTelemetry
Collector's OTLP/HTTP port (`4318`), the same endpoint the other demo services
use. Export endpoint, resource attributes, and service name are all taken from
the standard OpenTelemetry environment variables.

### Create new spans

This service creates no spans of its own. It does not obtain a tracer, does not
call `start_as_current_span`, and does not enrich spans using `set_attribute`.
All of its spans come from FastAPI's built-in telemetry and from the `requests`
and HTTPX instrumentation libraries.

## Metrics

### Initializing Metrics

`_configure_telemetry` first creates a meter provider with a periodic exporting
metric reader and an OTLP/HTTP metric exporter, registers it globally, and
passes a meter to the chat interface to create the service's custom instruments:

```python
meter_provider = MeterProvider(
    metric_readers=[
        PeriodicExportingMetricReader(OTLPMetricExporter()),
    ],
)
metrics.set_meter_provider(meter_provider)
init_metrics(metrics.get_meter(__name__))
```

Because the meter provider is registered before the instrumentation libraries
are enabled, the HTTP client metrics that the `requests` and HTTPX
instrumentation libraries emit are exported as well, along with the HTTP server
metrics from FastAPI's built-in telemetry.

The service also sets `OTEL_PYTHON_SDK_INTERNAL_METRICS_ENABLED=true`, which
enables the Python SDK's own
[self-observability metrics](/docs/specs/semconv/otel/sdk-metrics/), which the
[Self-Observability dashboard](../../self-observability-dashboard/) displays.
See the [metric coverage matrix](../../telemetry-features/metric-coverage/).

### Custom metrics

The service defines one counter, `demo.chatbot.requests`, in `init_metrics`:

```python
chatbot_requests_counter = meter.create_counter(
    "demo.chatbot.requests",
    unit="{request}",
    description="Number of chat messages sent from the chatbot UI to the agent",
)
```

`chat_with_agent` increments it by one, without attributes, each time a chat
message is sent to the agent:

```python
if chatbot_requests_counter is not None:
    chatbot_requests_counter.add(1)
```

The counter is charted in the **Agent Services** dashboard in Grafana.

## Logs

The service configures the Python standard library logger only:

```python
logging.basicConfig(level=logging.INFO)
```

Requests to the agent, and any errors, are logged through it in
`chat_with_agent`:

```python
logging.info(f"Sending request {payload} to Agent")
```

Because no `LoggerProvider` or `LoggingHandler` is set up, these records go to
stdout and are collected by the container runtime instead of being exported over
OTLP, so they are not correlated with traces. See the
[log coverage matrix](../../telemetry-features/log-coverage/).

## OpAMP

When `OPAMP_SERVER_ENDPOINT` is set, as it is in Docker Compose, the service
starts an OpAMP client from the `opentelemetry-opamp-client` package before
launching the UI. The client connects to the demo's OpAMP server over WebSocket
and reports the service's resource attributes, health, and a heartbeat every 30
seconds. It does not accept remote configuration.

For the full list of environment variables and troubleshooting steps, see the
[service README](https://github.com/open-telemetry/opentelemetry-demo/tree/main/src/chatbot#readme).
