---
title: 插桩
aliases: [manual]
weight: 20
description: OpenTelemetry Python 手动插桩
default_lang_commit: 849387f51615f3f2127385cae60454ced8c4560c
cSpell:ignore: millis ottrace textmap
---

<!-- markdownlint-disable no-duplicate-heading -->

{{% include instrumentation-intro.md %}}

## 配置 {#setup}

首先，确保你已经安装了 API 和 SDK 包：

```shell
pip install opentelemetry-api
pip install opentelemetry-sdk
```

## 链路 {#traces}

### 获取一个 Tracer {#acquire-tracer}

要开始进行链路追踪，你需要初始化一个
[`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)，
并可选择将其设置为全局默认。

```python
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import (
    BatchSpanProcessor,
    ConsoleSpanExporter,
)

provider = TracerProvider()
processor = BatchSpanProcessor(ConsoleSpanExporter())
provider.add_span_processor(processor)

# 设置全局默认的 tracer provider
trace.set_tracer_provider(provider)

# 从全局 tracer provider 创建一个 tracer
tracer = trace.get_tracer("my.tracer.name")
```

### 创建 Span {#creating-spans}

要创建一个 [Span](/docs/concepts/signals/traces/#spans)，通常希望将其作为当前 Span 启动。

```python
def do_work():
    with tracer.start_as_current_span("span-name") as span:
        # 执行一些将由 'span' 跟踪的工作
        print("doing some work...")
        # 当 'with' 代码块离开作用域时，'span' 会自动关闭
```

你也可以使用 `start_span` 创建一个不设为当前 Span 的 Span。这通常用于跟踪并发或异步操作。

### 创建嵌套 Span {#creating-nested-spans}

如果你有一个独立的子操作，希望将其作为另一个操作的一部分进行跟踪，可以创建
[Span](/docs/concepts/signals/traces/#spans) 来表示这种关系：

```python
def do_work():
    with tracer.start_as_current_span("parent") as parent:
        # 执行一些将由 'parent' 跟踪的工作
        print("doing some work...")
        # 创建一个嵌套 Span 来跟踪嵌套的工作
        with tracer.start_as_current_span("child") as child:
            # 执行一些将由 'child' 跟踪的工作
            print("doing some nested work...")
            # 嵌套 Span 离开作用域时会被关闭

        # 这个 Span 离开作用域时也会被关闭
```

在链路可视化工具中查看 Span 时，`child` 会被跟踪为 `parent` 下的嵌套 Span。

### 使用装饰器创建 Span {#creating-spans-with-decorators}

让单个 [Span](/docs/concepts/signals/traces/#spans) 跟踪整个函数的执行是常见做法。
在这种情况下，你可以使用一个装饰器来减少代码：

```python
@tracer.start_as_current_span("do_work")
def do_work():
    print("doing some work...")
```

使用该装饰器等价于在 `do_work()` 内部创建 Span，并在 `do_work()` 结束时结束它。

要使用该装饰器，你的函数声明处必须能访问到一个 `tracer` 实例。

### 获取当前 Span {#get-the-current-span}

有时，访问某一时刻的当前 [Span](/docs/concepts/signals/traces/#spans) 会很有帮助，
这样你可以为其补充更多信息。

```python
from opentelemetry import trace

current_span = trace.get_current_span()
# 为 'current_span' 补充一些信息
```

### 为 Span 添加属性 {#add-attributes-to-a-span}

[属性](/docs/concepts/signals/traces/#attributes)允许你向
[Span](/docs/concepts/signals/traces/#spans) 附加键值对，
使其携带有关当前正在跟踪的操作的更多信息。

```python
from opentelemetry import trace

current_span = trace.get_current_span()

current_span.set_attribute("operation.value", 1)
current_span.set_attribute("operation.name", "Saying hello!")
current_span.set_attribute("operation.other-stuff", [1, 2, 3])
```

### 添加语义属性 {#add-semantic-attributes}

[语义属性](/docs/specs/semconv/general/trace/)是预定义的
[属性](/docs/concepts/signals/traces/#attributes)，是常见数据类型的通用命名约定。
使用语义属性可以让你在系统中统一这类信息。

要在 Python 中使用语义属性，请确保已安装语义约定包：

```shell
pip install opentelemetry-semantic-conventions
```

然后就可以在代码中使用它：

```python
from opentelemetry import trace
from opentelemetry.semconv.trace import SpanAttributes

// ...

current_span = trace.get_current_span()
current_span.set_attribute(SpanAttributes.HTTP_METHOD, "GET")
current_span.set_attribute(SpanAttributes.HTTP_URL, "https://opentelemetry.io/")
```

### 添加事件 {#adding-events}

[事件](/docs/concepts/signals/traces/#span-events)是
[Span](/docs/concepts/signals/traces/#spans) 上的一条人类可读消息，
表示其生命周期内“发生了某事”。你可以将其视为一种原始日志。

```python
from opentelemetry import trace

current_span = trace.get_current_span()

current_span.add_event("Gonna try it!")

# 执行操作

current_span.add_event("Did it!")
```

### 添加链接 {#adding-links}

创建 [Span](/docs/concepts/signals/traces/#spans) 时可以携带零个或多个 Span
[链接](/docs/concepts/signals/traces/#span-links)，以因果关系将其与另一个 Span 关联。
创建链接需要一个 Span 上下文。

```python
from opentelemetry import trace

tracer = trace.get_tracer(__name__)

with tracer.start_as_current_span("span-1"):
    # 执行一些由 'span-1' 跟踪的工作。
    ctx = trace.get_current_span().get_span_context()
    link_from_span_1 = trace.Link(ctx)

with tracer.start_as_current_span("span-2", links=[link_from_span_1]):
    # 执行一些由 'span-2' 跟踪的工作。
    # 'span-2' 中的链接与 'span-1' 有因果关系，
    # 但它不是子 Span。
    pass
```

### 设置 Span 状态 {#set-span-status}

{{% include "span-status-preamble.md" %}}

```python
from opentelemetry import trace
from opentelemetry.trace import Status, StatusCode

current_span = trace.get_current_span()

try:
    # 可能失败的代码
except:
    current_span.set_status(Status(StatusCode.ERROR))
```

### 在 Span 中记录异常 {#record-exceptions-in-spans}

当异常发生时，记录异常是一个好主意。建议同时设置
[Span 状态](#set-span-status)。

```python
from opentelemetry import trace
from opentelemetry.trace import Status, StatusCode

current_span = trace.get_current_span()

try:
    # 可能失败的代码

# 建议在你的代码中捕获更具体的异常
except Exception as ex:
    current_span.set_status(Status(StatusCode.ERROR))
    current_span.record_exception(ex)
```

### 更改默认传播格式 {#change-the-default-propagation-format}

默认情况下，OpenTelemetry Python 使用以下传播格式：

- W3C Trace Context
- W3C Baggage

如果你需要更改默认值，可以通过环境变量或代码来实现：

#### 使用环境变量 {#using-environment-variables}

你可以将 `OTEL_PROPAGATORS` 环境变量设置为逗号分隔的列表。可接受的值为：

- `"tracecontext"`：W3C Trace Context
- `"baggage"`：W3C Baggage
- `"b3"`：B3 Single
- `"b3multi"`：B3 Multi
- `"jaeger"`：Jaeger
- `"xray"`：AWS X-Ray（第三方）
- `"ottrace"`：OT Trace（第三方）
- `"none"`：不自动配置传播器。

默认配置等价于 `OTEL_PROPAGATORS="tracecontext,baggage"`。

#### 使用 SDK API {#using-sdk-apis}

或者，你可以在代码中更改格式。

例如，如果你需要改用 Zipkin 的 B3 传播格式，可以安装 B3 包：

```shell
pip install opentelemetry-propagator-b3
```

然后在链路追踪初始化代码中设置 B3 传播器：

```python
from opentelemetry.propagate import set_global_textmap
from opentelemetry.propagators.b3 import B3Format

set_global_textmap(B3Format())
```

请注意，环境变量会覆盖代码中的配置。

### 延伸阅读 {#further-reading}

- [链路概念](/docs/concepts/signals/traces/)
- [链路规范](/docs/specs/otel/overview/#tracing-signal)
- [Python 链路 API 文档](https://opentelemetry-python.readthedocs.io/en/latest/api/trace.html)
- [Python 链路 SDK 文档](https://opentelemetry-python.readthedocs.io/en/latest/sdk/trace.html)

## 指标 {#metrics}

要开始收集指标，你需要初始化一个
[`MeterProvider`](/docs/specs/otel/metrics/api/#meterprovider)，并可选择将其设置为全局默认。

```python
from opentelemetry import metrics
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import (
    ConsoleMetricExporter,
    PeriodicExportingMetricReader,
)

metric_reader = PeriodicExportingMetricReader(ConsoleMetricExporter())
provider = MeterProvider(metric_readers=[metric_reader])

# 设置全局默认的 meter provider
metrics.set_meter_provider(provider)

# 从全局 meter provider 创建一个 meter
meter = metrics.get_meter("my.meter.name")
```

### 创建并使用同步仪器 {#creating-and-using-synchronous-instruments}

仪器（Instrument）用于对你的应用进行测量。
[同步仪器](/docs/specs/otel/metrics/api/#synchronous-and-asynchronous-instruments)
与应用/业务处理逻辑内联使用，例如处理请求或调用另一个服务时。

首先，创建你的仪器。仪器通常只在模块或类级别创建一次，然后与业务逻辑内联使用。
以下示例使用 [Counter](/docs/specs/otel/metrics/api/#counter) 仪器统计已完成的工作项数量：

```python
work_counter = meter.create_counter(
    "work.counter", unit="1", description="Counts the amount of work done"
)
```

下面的代码使用 Counter 的[添加操作](/docs/specs/otel/metrics/api/#add)将计数增加 1，
并将工作项类型作为属性。

```python
def do_work(work_item):
    # 统计正在执行的工作
    work_counter.add(1, {"work.type": work_item.work_type})
    print("doing some work...")
```

### 创建并使用异步仪器 {#creating-and-using-asynchronous-instruments}

[异步仪器](/docs/specs/otel/metrics/api/#synchronous-and-asynchronous-instruments)
允许用户注册回调函数，这些函数会按需调用以进行测量。
这对于定期测量无法直接插桩的值很有用。异步仪器在创建时可传入零个或多个回调，
这些回调会在指标收集期间被调用。每个回调接受来自 SDK 的选项并返回其观测结果。

此示例使用一个[异步 Gauge](/docs/specs/otel/metrics/api/#asynchronous-gauge)
仪器，通过抓取 HTTP 端点来报告配置服务器提供的当前配置版本。
首先，编写一个用于进行观测的回调：

```python
from typing import Iterable
from opentelemetry.metrics import CallbackOptions, Observation


def scrape_config_versions(options: CallbackOptions) -> Iterable[Observation]:
    r = requests.get(
        "http://configserver/version_metadata", timeout=options.timeout_millis / 10**3
    )
    for metadata in r.json():
        yield Observation(
            metadata["version_num"], {"config.name": metadata["version_num"]}
        )
```

请注意，OpenTelemetry 会向回调传递包含超时时间的选项。回调应遵守此超时时间，
以免无限期阻塞。最后，使用该回调创建仪器以注册它：

```python
meter.create_observable_gauge(
    "config.version",
    callbacks=[scrape_config_versions],
    description="The active config version for each configuration",
)
```

### 延伸阅读 {#further-reading-1}

- [指标概念](/docs/concepts/signals/metrics/)
- [指标规范](/docs/specs/otel/metrics/)
- [Python 指标 API 文档](https://opentelemetry-python.readthedocs.io/en/latest/api/metrics.html)
- [Python 指标 SDK 文档](https://opentelemetry-python.readthedocs.io/en/latest/sdk/metrics.html)

## 日志 {#logs}

日志 API 和 SDK 目前仍在开发中。要开始收集日志，你需要初始化一个
[`LoggerProvider`](/docs/specs/otel/logs/api/#loggerprovider)，并可选择将其设置为全局默认。
然后使用 Python 内置的 logging 模块创建 OpenTelemetry 可以处理的日志记录。

```python
import logging
from opentelemetry.sdk._logs import LoggerProvider, LoggingHandler
from opentelemetry.sdk._logs.export import BatchLogRecordProcessor, ConsoleLogRecordExporter # 在低于 1.39.0 的版本中为 ConsoleLogExporter
from opentelemetry._logs import set_logger_provider

provider = LoggerProvider()
processor = BatchLogRecordProcessor(ConsoleLogRecordExporter())
provider.add_log_record_processor(processor)
# 设置全局默认的 logger provider
set_logger_provider(provider)

handler = LoggingHandler(level=logging.INFO, logger_provider=provider)
logging.basicConfig(handlers=[handler], level=logging.INFO)

logging.getLogger(__name__).info("This is an OpenTelemetry log record!")
```

### 延伸阅读 {#further-reading-2}

- [日志概念](/docs/concepts/signals/logs/)
- [日志规范](/docs/specs/otel/logs/)
- [Python 日志 API 文档](https://opentelemetry-python.readthedocs.io/en/latest/api/_logs.html)
- [Python 日志 SDK 文档](https://opentelemetry-python.readthedocs.io/en/latest/sdk/_logs.html)

## 语义约定稳定性 {#semantic-convention-stability}

Python [插桩库](/docs/languages/python/libraries/)支持
`OTEL_SEMCONV_STABILITY_OPT_IN` 环境变量。你可以使用它来控制插桩输出稳定的语义约定、
先前的实验性约定，还是在迁移期间同时输出两者。

从 OpenTelemetry Python 1.44.0 / 0.65b0 开始，支持 HTTP 和数据库。该变量接受逗号分隔的值列表：

- `http`：输出新的稳定 HTTP 和网络约定，并停止输出插桩先前使用的旧实验性 HTTP 和网络约定。
- `http/dup`：同时输出旧的与稳定的 HTTP 和网络约定，以实现无缝迁移。
- `database`：输出新的稳定数据库约定，并停止输出插桩先前使用的旧实验性数据库约定。
- `database/dup`：同时输出旧的与稳定的数据库约定，以实现无缝迁移。
- `gen_ai_latest_experimental`：输出插桩支持的最新实验性 GenAI 约定，而不是较旧的 GenAI 约定。

如果未设置该变量，插桩默认继续输出先前的实验性约定。
当某个值及其 `/dup` 变体同时存在时，`/dup` 变体优先。

例如：

```shell
export OTEL_SEMCONV_STABILITY_OPT_IN=http/dup,database
```

有关特定包的详细信息，请参阅
[opentelemetry-python-contrib Read the Docs](https://opentelemetry-python-contrib.readthedocs.io/)
上各个插桩的文档。

## 后续步骤 {#next-steps}

你还需要配置合适的导出器，将
[遥测数据导出](/docs/languages/python/exporters)到一个或多个遥测后端。
