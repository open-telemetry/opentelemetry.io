---
title: Agent Service
linkTitle: Agent
cSpell:ignore: fastapi httpx langchain langgraph ofrep openai openfeature
---

This service provides the AI assistant for the demo. It exposes a FastAPI
endpoint that accepts a user prompt, routes it through a LangGraph ReAct agent,
and calls the shop's APIs through built-in tools or through tools loaded from
the [MCP service](../mcp/).

[Agent service source](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/agent/)

## LLM Configuration

By default, this service replays recorded LLM responses so that the demo runs
without a live model. To use a real OpenAI-compatible LLM, populate the
following environment variables in the `.env.override` file:

```text
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
API_KEY=<replace with API key>
USE_VCR=False
```

## Instrumentation libraries

This service is not started through the `opentelemetry-instrument` wrapper. The
`Dockerfile` runs the script directly, and instrumentation is set up in code:

```dockerfile
CMD ["python", "run.py"]
```

In `run.py`, the [Traceloop SDK](https://www.traceloop.com/) initializes the
OpenTelemetry SDK and enables its bundle of generative-AI instrumentation
libraries. The feature flag client is then set up, and the HTTPX instrumentation
is enabled explicitly. The OpenAI instrumentation is also enabled explicitly if
Traceloop has not already done so:

```python
Traceloop.init(
    app_name=os.getenv("OTEL_SERVICE_NAME", "agent"),
)

init_feature_flags()

HTTPXClientInstrumentor().instrument()

if not OpenAIInstrumentor().is_instrumented_by_opentelemetry:
    OpenAIInstrumentor().instrument()
```

The FastAPI instrumentation is applied once the application object exists, in
`start_servers`:

```python
FastAPIInstrumentor.instrument_app(agent.app)
```

Together these produce spans without any manual span creation:

- `opentelemetry-instrumentation-fastapi` — server spans for requests to
  `POST /prompt`.
- `opentelemetry-instrumentation-httpx` — client spans for outbound calls, both
  to the LLM API and to the frontend API used by the shop tools.
- Traceloop's bundle, in particular `opentelemetry-instrumentation-langchain`,
  `opentelemetry-instrumentation-openai` and `opentelemetry-instrumentation-mcp`
  — spans for the LangChain and LangGraph steps, the LLM invocations, and MCP
  tool calls when `MCP_ENABLED=True`.
- `openfeature-hooks-opentelemetry` — span events for feature flag evaluations,
  see [Feature flag evaluations](#feature-flag-evaluations).

## Traces

### Initializing Tracing

`Traceloop.init()` creates a tracer provider with a batch span processor and an
OTLP exporter, and registers it as the global tracer provider. The
instrumentation libraries above therefore share a single export pipeline.

The export endpoint is taken from `TRACELOOP_BASE_URL` rather than
`OTEL_EXPORTER_OTLP_ENDPOINT`, and Traceloop appends `/v1/traces` to it. In
Docker Compose this points at the OpenTelemetry Collector's OTLP/HTTP port. The
`app_name` argument becomes the `service.name` resource attribute, and
additional resource attributes are read from `OTEL_RESOURCE_ATTRIBUTES`.

### Create new spans

The `run_agent` method is wrapped in Traceloop's `@workflow` decorator, which
starts a span for the whole agent run. The LLM and tool spans created by the
instrumentation libraries become children of it:

```python
@workflow(name="astronomy_shop_agent_workflow")
async def run_agent(self, input_prompt, history: List[Dict] | None = None):
```

This produces a span named `astronomy_shop_agent_workflow`. Because a single
prompt can trigger several reasoning and tool-calling turns, this span is what
groups one end-to-end agent run together.

The agent itself is created with an explicit name:

```python
agent = create_agent(
    model,
    tools=tools,
    system_prompt=system_prompt,
    name="astronomy_shop_agent",
)
```

As a result, the LangGraph `invoke_agent` span reports
`gen_ai.agent.name=astronomy_shop_agent` instead of the LangGraph framework's
default agent name.

Beyond this decorator, the service does not use the OpenTelemetry tracing API
directly: it does not create spans with `start_as_current_span`, and it does not
enrich spans using `set_attribute`.

### Feature flag evaluations

The service reads the `aiSlowResponse` and `aiRunawayAgent`
[feature flags](../../feature-flags/) through the OpenFeature SDK. In
`init_feature_flags`, the `FLAGD_PROTOCOL` environment variable selects how the
service connects to flagd: the flagd gRPC provider (`grpc`, the default) or the
OFREP provider (`ofrep`). The OpenTelemetry `TracingHook` is then registered, so
each flag evaluation is recorded as an event on the active span:

```python
def init_feature_flags() -> None:
    protocol = (os.environ.get("FLAGD_PROTOCOL") or "grpc").strip().lower()
    host = os.environ.get("FLAGD_HOST") or "flagd"
    if protocol == "grpc":
        provider = FlagdProvider(
            host=host,
            port=int(os.environ.get("FLAGD_PORT") or 8013),
        )
    elif protocol == "ofrep":
        port = os.environ.get("FLAGD_OFREP_PORT") or "8016"
        provider = OFREPProvider(base_url=f"http://{host}:{port}")
    else:
        raise ValueError(
            f"Unsupported FLAGD_PROTOCOL: {protocol}. "
            "Supported values: grpc, ofrep"
        )
    api.set_provider(provider)
    api.add_hooks([TracingHook()])
```

### Prompt and completion content

The bundled generative-AI instrumentations follow the OpenTelemetry
[generative AI semantic conventions](/docs/specs/semconv/gen-ai/) and record
prompts and completions as span attributes, `gen_ai.input.messages` and
`gen_ai.output.messages`. Set `TRACELOOP_TRACE_CONTENT=false` to keep prompt and
completion content out of the exported spans.

## Metrics

### Initializing Metrics

`Traceloop.init()` also configures metrics, unless
`TRACELOOP_METRICS_ENABLED=false` is set. It creates a meter provider with a
periodic exporting metric reader and registers it globally, so the metrics
emitted by the FastAPI, HTTPX and OpenAI instrumentation libraries are exported.
These include the `gen_ai.client.token.usage` metric for LLM calls.

When replaying recorded LLM responses (`USE_VCR=True`), each recorded response
includes a `usage` block, so token usage metrics and `gen_ai.usage.*` span
attributes are still emitted. These values are estimates computed when the
responses were recorded, not values reported by an LLM provider.

The service also sets `OTEL_PYTHON_SDK_INTERNAL_METRICS_ENABLED=true`, which
enables the Python SDK's own
[self-observability metrics](/docs/specs/semconv/otel/sdk-metrics/).

### Custom metrics

This service does not define custom metrics. It does not obtain a meter or
create any instruments of its own.

## Logs

The service configures the Python standard library logger only:

```python
logging.basicConfig(level=logging.INFO)
```

Traceloop's log export is disabled by default, and the service does not set up a
`LoggerProvider` or a `LoggingHandler`. Log records are written to stdout and
collected by the container runtime instead of being exported over OTLP, so they
are not correlated with traces. See the
[log coverage matrix](../../telemetry-features/log-coverage/).

For the full list of environment variables and troubleshooting steps, see the
[service README](https://github.com/open-telemetry/opentelemetry-demo/tree/main/src/agent#readme).
