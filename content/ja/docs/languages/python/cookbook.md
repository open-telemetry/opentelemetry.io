---
title: クックブック
weight: 100
default_lang_commit: 1b0aaa99aa3991e382269405f3b3d88c262e1175
---

このページは、よくあるシナリオのためのクックブックです。

## 新しいスパンを作成する {#create-a-new-span}

```python
from opentelemetry import trace

tracer = trace.get_tracer("my.tracer")
with tracer.start_as_current_span("print") as span:
    print("foo")
    span.set_attribute("printed_string", "foo")
```

## スパンの取得と変更 {#getting-and-modifying-a-span}

```python
from opentelemetry import trace

current_span = trace.get_current_span()
current_span.set_attribute("hometown", "Seattle")
```

## ネストしたスパンを作成する {#create-a-nested-span}

```python
from opentelemetry import trace
import time

tracer = trace.get_tracer("my.tracer")

# いくつかの処理を追跡するための新しいスパンを作成
with tracer.start_as_current_span("parent"):
    time.sleep(1)

    # ネストした処理を追跡するためのネストしたスパンを作成
    with tracer.start_as_current_span("child"):
        time.sleep(2)
        # ネストしたスパンはスコープを抜けると閉じられます

    # ここで再び親スパンが現在のスパンになります
    time.sleep(1)

    # このスパンもスコープを抜けると閉じられます
```

## 異なるコンテキストでバゲッジを取得する {#capturing-baggage-at-different-contexts}

```python
from opentelemetry import trace, baggage

tracer = trace.get_tracer("my.tracer")
with tracer.start_as_current_span(name="root span") as root_span:
    parent_ctx = baggage.set_baggage("context", "parent")
    with tracer.start_as_current_span(
        name="child span", context=parent_ctx
    ) as child_span:
        child_ctx = baggage.set_baggage("context", "child")

print(baggage.get_baggage("context", parent_ctx))
print(baggage.get_baggage("context", child_ctx))
```

## スパンコンテキストを手動で設定する {#manually-setting-span-context}

通常は、アプリケーションやサービングフレームワークがトレースコンテキストの伝搬を処理してくれます。
ただし、場合によってはトレースコンテキストを自分で保存し（`.inject` を使用）、別の場所で復元し（`.extract` を使用）なければならないことがあります。

```python
from opentelemetry import trace, context
from opentelemetry.trace import NonRecordingSpan, SpanContext, TraceFlags
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, BatchSpanProcessor
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator

# 何が起きているかを確認できるよう、スパンをコンソールに書き出すシンプルなプロセッサーを設定します。
trace.set_tracer_provider(TracerProvider())
trace.get_tracer_provider().add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

tracer = trace.get_tracer("my.tracer")

# TextMapPropagator は、デフォルトでは Carrier として dict のような任意のオブジェクトで動作します。
# カスタムの getter や setter を実装することもできます。
with tracer.start_as_current_span('first-trace'):
    carrier = {}
    # 現在のコンテキストを carrier に書き込みます。
    TraceContextTextMapPropagator().inject(carrier)

# 以下は別のスレッド、別のマシンなどで行われる可能性があります。
# 典型的には別のマイクロサービス上で行われ、carrier は HTTP ヘッダー経由で
# 転送されているはずです。

# carrier からトレースコンテキストを抽出します。
# これは上で inject された場合の典型的な carrier の例です。
carrier = {'traceparent': '00-a9c3b99a95cc045e573e163c3ac80a77-d99d251a8caecd06-01'}
# そして、propagator を使ってそこからコンテキストを取得します。
ctx = TraceContextTextMapPropagator().extract(carrier=carrier)

# carrier からトレースコンテキストを抽出するかわりに、すでに SpanContext
# オブジェクトを持っている場合は、次のようにトレースコンテキストを取得できます。
span_context = SpanContext(
    trace_id=2604504634922341076776623263868986797,
    span_id=5213367945872657620,
    is_remote=True,
    trace_flags=TraceFlags(0x01)
)
ctx = trace.set_span_in_context(NonRecordingSpan(span_context))

# これで、トレースコンテキストを利用する方法がいくつかあります。

# スパンを開始するときにコンテキストオブジェクトを渡せます。
with tracer.start_as_current_span('child', context=ctx) as span:
    span.set_attribute('primes', [2, 3, 5, 7])

# あるいは、それを現在のコンテキストにすると、次のスパンがそれを引き継ぎます。
# 戻り値のトークンを使うと、前のコンテキストを復元できます。
token = context.attach(ctx)
try:
    with tracer.start_as_current_span('child') as span:
        span.set_attribute('evens', [2, 4, 6, 8])
finally:
    context.detach(token)
```

## トレースステートとトレースフラグの設定 {#setting-trace-state-and-trace-flags}

スパンの[トレースステート](https://www.w3.org/TR/trace-context/#tracestate-header)は、[W3C Trace Context](https://www.w3.org/TR/trace-context/) のベンダー固有の `tracestate` ヘッダーを運びます。
トレースステートとスパンの[トレースフラグ](https://www.w3.org/TR/trace-context/#trace-flags)は、いずれも `start_span` や `start_as_current_span` のパラメーターではありません。
これらはスパンを開始した結果であり、入力ではないため、設定する方法は2つしかありません。
有効な親スパンコンテキストから継承するか、サンプラーに生成させるかです。

よくある間違いは、トレースフィールドのプレーンな辞書から `Context` を構築することです。
`Context` は `trace_id` や `span_id` フィールドを持つレコードではなく、実行時に生成されるキーを持つ不透明なキーバリューマッピングであるため、この方法は機能しません。
これらの名前を書き込んでも、読み取られることのない値が格納されるだけで、スパンはトレースステートが空のルートスパンとして開始されます。

### 親からトレースステートを継承する {#inheriting-trace-state-from-a-parent}

トレースステートを持つ親の下でスパンを開始するには、親スパンコンテキストを `NonRecordingSpan` でラップして `Context` に設定します。
[スパンコンテキストを手動で設定する](#manually-setting-span-context)と同様の方法です。

```python
from opentelemetry import trace
from opentelemetry.context import Context
from opentelemetry.trace import NonRecordingSpan, SpanContext, TraceFlags, TraceState
from opentelemetry.sdk.trace import TracerProvider

trace.set_tracer_provider(TracerProvider())
tracer: trace.Tracer = trace.get_tracer("my.tracer")

# トレース ID とスパン ID は有効、つまりゼロでない値でなければなりません。
# すべてゼロの ID で構築されたスパンコンテキストは有効ではないため、SDK はそれを無視し、
# ルートスパンを開始してトレースステートをエラーなしで破棄します。
parent_span_context: SpanContext = SpanContext(
    trace_id=0x0AF7651916CD43DD8448EB211C80319C,
    span_id=0x00F067AA0BA902B7,
    is_remote=True,
    trace_flags=TraceFlags(TraceFlags.SAMPLED),
    trace_state=TraceState([("vendor_key", "vendor_value")]),
)
ctx: Context = trace.set_span_in_context(NonRecordingSpan(parent_span_context))

with tracer.start_as_current_span("child", context=ctx) as span:
    # 出力: vendor_key=vendor_value
    print(span.get_span_context().trace_state.to_header())
```

通常、親スパンコンテキストを手動で構築する必要はありません。
プロパゲーターが受信リクエストの `traceparent` ヘッダーと `tracestate` ヘッダーを抽出する際に自動的に行います。
詳しくは[伝搬](../propagation/)を参照してください。

### トレースステートにエントリを追加する {#adding-an-entry-to-a-trace-state}

`TraceState` はイミュータブルであるため、`add`、`update`、`delete` は元のインスタンスを変更せず、新しいインスタンスを返します。
受信したトレースステートに独自のエントリを追加するには、受け取ったスパンコンテキストから新しいスパンコンテキストを構築します。

```python
from opentelemetry import trace
from opentelemetry.context import Context
from opentelemetry.trace import NonRecordingSpan, SpanContext, TraceState
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
from opentelemetry.sdk.trace import TracerProvider

trace.set_tracer_provider(TracerProvider())
tracer: trace.Tracer = trace.get_tracer("my.tracer")

carrier: dict[str, str] = {
    "traceparent": "00-0af7651916cd43dd8448eb211c80319c-00f067aa0ba902b7-01",
    "tracestate": "vendor_key=vendor_value",
}
incoming_ctx: Context = TraceContextTextMapPropagator().extract(carrier=carrier)
incoming: SpanContext = trace.get_current_span(incoming_ctx).get_span_context()

updated_trace_state: TraceState = incoming.trace_state.add("my_key", "my_value")

updated_span_context: SpanContext = SpanContext(
    trace_id=incoming.trace_id,
    span_id=incoming.span_id,
    is_remote=incoming.is_remote,
    trace_flags=incoming.trace_flags,
    trace_state=updated_trace_state,
)
updated_ctx: Context = trace.set_span_in_context(NonRecordingSpan(updated_span_context))

with tracer.start_as_current_span("child", context=updated_ctx) as span:
    # 出力: my_key=my_value,vendor_key=vendor_value
    print(span.get_span_context().trace_state.to_header())
```

W3C Trace Context 仕様の要件に従い、新しいエントリは先頭に配置されます。

### ルートスパンにトレースステートを設定する {#setting-trace-state-on-a-root-span}

ルートスパンには継承元の親がないため、トレースステートを与える唯一の方法はサンプラーです。
SDK はすべての新しいスパンのトレースステートを、サンプラーが返す `SamplingResult` から取得します。
すでに使用しているサンプラーをラップして、サンプリングの判断を維持しつつ、トレースステートがない場合にのみトレースステートを提供するようにします。

```python
from collections.abc import Sequence

from opentelemetry import trace
from opentelemetry.context import Context
from opentelemetry.trace import Link, SpanKind, TraceState
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.sampling import ALWAYS_ON, ParentBased, Sampler, SamplingResult
from opentelemetry.util.types import Attributes


class TraceStateSeedingSampler(Sampler):
    """サンプリングの判断を委譲し、ルートスパンにトレースステートを付与します。"""

    def __init__(self, delegate: Sampler, seed: TraceState) -> None:
        self._delegate: Sampler = delegate
        self._seed: TraceState = seed

    def should_sample(
        self,
        parent_context: Context | None,
        trace_id: int,
        name: str,
        kind: SpanKind | None = None,
        attributes: Attributes = None,
        links: Sequence[Link] | None = None,
        trace_state: TraceState | None = None,
    ) -> SamplingResult:
        result: SamplingResult = self._delegate.should_sample(
            parent_context, trace_id, name, kind, attributes, links, trace_state
        )
        if result.trace_state:
            return result
        return SamplingResult(result.decision, result.attributes, self._seed)

    def get_description(self) -> str:
        return f"TraceStateSeedingSampler{{{self._delegate.get_description()}}}"


# ルートサンプラーのみがラップされるため、親を持つスパンは
# その親のトレースステートを引き続き継承します。
provider: TracerProvider = TracerProvider(
    sampler=ParentBased(
        root=TraceStateSeedingSampler(ALWAYS_ON, TraceState([("vendor_key", "vendor_value")]))
    )
)
tracer: trace.Tracer = provider.get_tracer("my.tracer")

with tracer.start_as_current_span("root") as span:
    # 出力: vendor_key=vendor_value
    print(span.get_span_context().trace_state.to_header())
```

### トレースフラグ {#trace-flags}

作成したスパンの `sampled` ビットを直接設定することはできません。
SDK はサンプリングの判断からそれを導出します。
スパンがサンプル済みとしてマークされるのは、サンプラーがそのスパンの記録とサンプリングの両方を行うという判断を返した場合に限ります。

つまり、トレースフラグはサンプラーの選択によって制御します。
デフォルトのサンプラー `ParentBased(root=ALWAYS_ON)` はリモートの親の判断を尊重します。
そのため、上記のように `TraceFlags(TraceFlags.SAMPLED)` で作成された親スパンコンテキストからは、サンプリングされ、記録も行われる子スパンが生成されます。
一方、`TraceFlags(TraceFlags.DEFAULT)` で作成された親スパンコンテキストからは、サンプリングも記録もされない子スパンが生成されます。
どちらの場合もトレースステートは継承されます。
トレースステートの継承はサンプリングの判断に依存しないためです。

## 異なる Resource を持つ複数のトレーサープロバイダーを使用する {#using-multiple-tracer-providers-with-different-resource}

```python
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, BatchSpanProcessor

# グローバルなトレーサープロバイダーは 1 度しか設定できません
trace.set_tracer_provider(
    TracerProvider(resource=Resource.create({"service.name": "service1"}))
)
trace.get_tracer_provider().add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

tracer = trace.get_tracer("tracer.one")
with tracer.start_as_current_span("some-name") as span:
    span.set_attribute("key", "value")



another_tracer_provider = TracerProvider(
    resource=Resource.create({"service.name": "service2"})
)
another_tracer_provider.add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

another_tracer = trace.get_tracer("tracer.two", tracer_provider=another_tracer_provider)
with another_tracer.start_as_current_span("name-here") as span:
    span.set_attribute("another-key", "another-value")
```
