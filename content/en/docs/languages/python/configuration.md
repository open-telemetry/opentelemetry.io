---
title: Declarative Configuration
weight: 100
cSpell:ignore: diceroller distro randint rolldice rollspan venv
---

Since the `v1.43.0` release of `opentelemetry-sdk`, the SDK supports [declarative
configuration](https://opentelemetry-python.readthedocs.io/en/latest/sdk/configuration.html#)
as an experimental feature. This page provides an overview of harnessing it. For more
context on the specification and motivation for using this, please refer [to this page](/docs/languages/sdk-configuration/declarative-configuration.md).

> [!NOTE]
>
> The `v1.43.0` and newer releases of `opentelemetry-sdk` require Python 3.10 or newer.
> If your system Python3 installation is older than that, please install a newer version.
> One way to maintain multiple installations of Python on your system is by using
> [uv](https://docs.astral.sh/uv/guides/install-python/)


We will be reusing the application developed in the [Getting Started](./getting-started.md)
page which uses the [Flask](https://flask.palletsprojects.com/) framework and has already
been manually instrumented. For setup instructions, please refer back to the
[Getting Started](./getting-started.md) page. For reference, the source code that
we will be using is:


<details>
<summary>Manually instrumented Flask application</summary>


```python
# These are the necessary import declarations
from opentelemetry import trace
from opentelemetry import metrics

from random import randint
from flask import Flask, request
import logging

# Acquire a tracer
tracer = trace.get_tracer("diceroller.tracer")
# Acquire a meter.
meter = metrics.get_meter("diceroller.meter")

# Now create a counter instrument to make measurements with
roll_counter = meter.create_counter(
    "dice.rolls",
    description="The number of rolls by roll value",
)

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@app.route("/rolldice")
def roll_dice():
    # This creates a new span that's the child of the current one
    with tracer.start_as_current_span("roll") as roll_span:
        player = request.args.get('player', default = None, type = str)
        result = str(roll())
        roll_span.set_attribute("roll.value", result)
        # This adds 1 to the counter for the given roll value
        roll_counter.add(1, {"roll.value": result})
        if player:
            logger.warning("%s is rolling the dice: %s", player, result)
        else:
            logger.warning("Anonymous player is rolling the dice: %s", result)
        return result

def roll():
    return randint(1, 6)
```


</details>


## Define the exporter configuration

Once the application has been setup, opt-in to using the declarative configuration by adding
the `opentelemetry-configuration` package with:
```shell
pip install opentelemetry-configuration
```

Let us define a minimal configuration for the SDK as shown below in a file `otel-config.yaml`:

```yaml
#otel-config.yaml
file_format: "1.0"

resource:
  attributes:
    - name: service.name
      value: dice-server

tracer_provider:
  processors:
    - simple:
        exporter:
          console: {}
  sampler:
    parent_based:
      root:
        always_on: {}

meter_provider:
  readers:
    - periodic:
        interval: 60000
        exporter:
          console: {}

logger_provider:
  processors:
    - simple:
        exporter:
          console: {}

propagator:
  composite:
    - tracecontext: {}
```

## Pass the configuration to the exporter and run the application

We can now pass this configuration to the SDK via the
`--config_file` command line option:

{{< tabpane text=true >}} {{% tab "Linux/macOS" %}}

```shell
opentelemetry-instrument \
    --config_file otel-config.yaml \
    flask run -p 8080
```

{{% /tab %}} {{% tab "Windows (PowerShell)" %}}

```powershell
opentelemetry-instrument `
    --config_file otel-config.yaml `
    flask run -p 8080
```

{{% /tab %}} {{< /tabpane >}}

### Using environment variables

Alternatively, you can set the environment variable `OTEL_CONFIG_FILE` to point
to the file. If you want to reference environment variables within the SDK
configuration file, please refer to the section on
[environment variable substitution](https://opentelemetry-python.readthedocs.io/en/latest/sdk/configuration.html#environment-variable-substitution).

> [!WARNING]
>
> Specification-defined `OTEL_*` environment variables with schema equivalents are
> ignored when the file is set. If you want to pass configuration via environment
> variables, ensure that the configuration file references them.

Once the configuration has been passed to the exporter, send a request to the
`/rolldice` endpoint on the instrumented server. As before, you’ll see two spans
in the trace emitted to the console, and the one called roll registers its parent
as the automatically created one:

<details>
<summary>View example output</summary>

```json
{
    "name": "roll",
    "context": {
        "trace_id": "0x3beac00a8e5f2c6a71f638359dc8574d",
        "span_id": "0xb8bdb8b1ba1dc585",
        "trace_state": "[]"
    },
    "kind": "SpanKind.INTERNAL",
    "parent_id": "0xda0cb18a7bbaadae",
    "start_time": "2026-12-01T00:40:16.271285Z",
    "end_time": "2026-12-01T00:40:16.271723Z",
    "status": {
        "status_code": "UNSET"
    },
    "attributes": {
        "roll.value": "3"
    },
    "events": [],
    "links": [],
    "resource": {
        "attributes": {
            "telemetry.sdk.language": "python",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.version": "1.45.2",
            "service.name": "dice-server"
        },
        "schema_url": ""
    }
}
{
    "name": "GET /rolldice",
    "context": {
        "trace_id": "0x3beac00a8e5f2c6a71f638359dc8574d",
        "span_id": "0xda0cb18a7bbaadae",
        "trace_state": "[]"
    },
    "kind": "SpanKind.SERVER",
    "parent_id": null,
    "start_time": "2026-12-01T00:40:16.270411Z",
    "end_time": "2026-12-01T00:40:16.272000Z",
    "status": {
        "status_code": "UNSET"
    },
    "attributes": {
        "http.method": "GET",
        "http.server_name": "127.0.0.1",
        "http.scheme": "http",
        "net.host.name": "localhost:8080",
        "http.host": "localhost:8080",
        "net.host.port": 8080,
        "http.target": "/rolldice",
        "net.peer.ip": "127.0.0.1",
        "net.peer.port": 56662,
        "http.user_agent": "curl/8.7.1",
        "http.flavor": "1.1",
        "http.route": "/rolldice",
        "http.status_code": 200
    },
    "events": [],
    "links": [],
    "resource": {
        "attributes": {
            "telemetry.sdk.language": "python",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.version": "1.45.2",
            "service.name": "dice-server"
        },
        "schema_url": ""
    }
}
{
    "body": "127.0.0.1 - - [30/Nov/2026 19:40:16] \"GET /rolldice HTTP/1.1\" 200 -",
    "severity_number": 9,
    "severity_text": "INFO",
    "attributes": null,
    "dropped_attributes": 0,
    "timestamp": "2026-12-01T00:40:16.272323Z",
    "observed_timestamp": "2026-12-01T00:40:16.272367Z",
    "trace_id": "0x00000000000000000000000000000000",
    "span_id": "0x0000000000000000",
    "trace_flags": 0,
    "resource": {
        "attributes": {
            "telemetry.sdk.language": "python",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.version": "1.45.2",
            "service.name": "dice-server"
        },
        "schema_url": ""
    },
    "event_name": ""
}
```

</details>

After sending a couple of requests, you can view the emitted metrics that should look like:


<details>
<summary>View example output</summary>

```json
{
    "resource_metrics": [
        {
            "resource": {
                "attributes": {
                    "telemetry.sdk.language": "python",
                    "telemetry.sdk.name": "opentelemetry",
                    "telemetry.sdk.version": "1.45.2",
                    "service.name": "dice-server"
                },
                "schema_url": ""
            },
            "scope_metrics": [
                {
                    "scope": {
                        "name": "opentelemetry.instrumentation.flask",
                        "version": "0.66b2",
                        "schema_url": "https://opentelemetry.io/schemas/1.11.0",
                        "attributes": null
                    },
                    "metrics": [
                        {
                            "name": "http.server.active_requests",
                            "description": "Measures the number of concurrent HTTP requests that are currently in-flight.",
                            "unit": "requests",
                            "data": {
                                "data_points": [
                                    {
                                        "attributes": {
                                            "http.method": "GET",
                                            "http.server_name": "127.0.0.1",
                                            "http.scheme": "http",
                                            "http.host": "localhost:8080",
                                            "http.flavor": "1.1"
                                        },
                                        "start_time_unix_nano": 1796085616270636000,
                                        "time_unix_nano": 1796085672310928000,
                                        "value": 0,
                                        "exemplars": []
                                    }
                                ],
                                "aggregation_temporality": 2,
                                "is_monotonic": false
                            }
                        },
                        {
                            "name": "http.server.duration",
                            "description": "Measures the duration of inbound HTTP requests.",
                            "unit": "ms",
                            "data": {
                                "data_points": [
                                    {
                                        "attributes": {
                                            "http.method": "GET",
                                            "http.server_name": "127.0.0.1",
                                            "http.scheme": "http",
                                            "net.host.name": "localhost:8080",
                                            "http.host": "localhost:8080",
                                            "net.host.port": 8080,
                                            "http.flavor": "1.1",
                                            "http.status_code": 200,
                                            "http.target": "/rolldice"
                                        },
                                        "start_time_unix_nano": 1796085616272226000,
                                        "time_unix_nano": 1796085672310928000,
                                        "count": 6,
                                        "sum": 18,
                                        "bucket_counts": [
                                            0,
                                            5,
                                            1,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0,
                                            0
                                        ],
                                        "explicit_bounds": [
                                            0.0,
                                            5.0,
                                            10.0,
                                            25.0,
                                            50.0,
                                            75.0,
                                            100.0,
                                            250.0,
                                            500.0,
                                            750.0,
                                            1000.0,
                                            2500.0,
                                            5000.0,
                                            7500.0,
                                            10000.0
                                        ],
                                        "min": 2,
                                        "max": 6,
                                        "exemplars": [
                                            {
                                                "filtered_attributes": {},
                                                "value": 2,
                                                "time_unix_nano": 1796085664008903000,
                                                "span_id": 12324894421796640063,
                                                "trace_id": 11497684512814549312108861345516480672
                                            },
                                            {
                                                "filtered_attributes": {},
                                                "value": 6,
                                                "time_unix_nano": 1796085664004786000,
                                                "span_id": 2942063822819229672,
                                                "trace_id": 300277537516469480600139012966699091455
                                            }
                                        ]
                                    }
                                ],
                                "aggregation_temporality": 2
                            }
                        }
                    ],
                    "schema_url": "https://opentelemetry.io/schemas/1.11.0"
                },
                {
                    "scope": {
                        "name": "diceroller.meter",
                        "version": "",
                        "schema_url": "",
                        "attributes": null
                    },
                    "metrics": [
                        {
                            "name": "dice.rolls",
                            "description": "The number of rolls by roll value",
                            "unit": "",
                            "data": {
                                "data_points": [
                                    {
                                        "attributes": {
                                            "roll.value": "3"
                                        },
                                        "start_time_unix_nano": 1796085616271370000,
                                        "time_unix_nano": 1796085672310928000,
                                        "value": 2,
                                        "exemplars": [
                                            {
                                                "filtered_attributes": {},
                                                "value": 1,
                                                "time_unix_nano": 1796085664006953000,
                                                "span_id": 9205416158764271232,
                                                "trace_id": 11497684512814549312108861345516480672
                                            }
                                        ]
                                    },
                                    {
                                        "attributes": {
                                            "roll.value": "6"
                                        },
                                        "start_time_unix_nano": 1796085664001544000,
                                        "time_unix_nano": 1796085672310928000,
                                        "value": 2,
                                        "exemplars": [
                                            {
                                                "filtered_attributes": {},
                                                "value": 1,
                                                "time_unix_nano": 1796085664003923000,
                                                "span_id": 14799005636838515161,
                                                "trace_id": 255224128061937352044208044888603352083
                                            }
                                        ]
                                    },
                                    {
                                        "attributes": {
                                            "roll.value": "5"
                                        },
                                        "start_time_unix_nano": 1796085664005604000,
                                        "time_unix_nano": 1796085672310928000,
                                        "value": 1,
                                        "exemplars": [
                                            {
                                                "filtered_attributes": {},
                                                "value": 1,
                                                "time_unix_nano": 1796085664005598000,
                                                "span_id": 11066796035356867547,
                                                "trace_id": 81312340155406764524837596551801471870
                                            }
                                        ]
                                    },
                                    {
                                        "attributes": {
                                            "roll.value": "1"
                                        },
                                        "start_time_unix_nano": 1796085664006368000,
                                        "time_unix_nano": 1796085672310928000,
                                        "value": 1,
                                        "exemplars": [
                                            {
                                                "filtered_attributes": {},
                                                "value": 1,
                                                "time_unix_nano": 1796085664006362000,
                                                "span_id": 3694316376088026722,
                                                "trace_id": 290320114536198392847088952436922810638
                                            }
                                        ]
                                    }
                                ],
                                "aggregation_temporality": 2,
                                "is_monotonic": true
                            }
                        }
                    ],
                    "schema_url": ""
                }
            ],
            "schema_url": ""
        }
    ]
}
```

</details>
