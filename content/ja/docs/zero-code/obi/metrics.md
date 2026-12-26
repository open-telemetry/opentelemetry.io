---
title: OBI がエクスポートするメトリクス
linkTitle: エクスポートされるメトリクス
description: OBI がエクスポートできるアプリケーション、ランタイム、ネットワークのメトリクスについて学びます。
weight: 21
default_lang_commit: 8c9a7a298f424d68945a9c58e7d2a4cd645d0c95
cSpell:ignore: eventloop gogc replicaset ringbuf statefulset stddev
---

OBI は、アプリケーション、ランタイム、およびネットワークのメトリクスを OpenTelemetry 形式と Prometheus 形式でエクスポートします。
MCP、GPU、およびランタイムのメトリクスを含むメトリクス定義については、[OBI テレメトリーカタログ](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/site/docs/metrics.md)を参照してください。

## 安定性 {#stability}

OBI は、レジストリで `stable` とマークされたテレメトリーの名前、型、単位、および意味を維持します。
これらの保証は、OTLP と組み込みの Prometheus 出力の両方に適用されます。
安定したメトリクスにも開発中の属性が含まれる場合があり、それらの属性は変更される可能性があります。
development、alpha、beta、または release candidate とマークされたテレメトリーも変更される可能性があります。
ネットワークフローの属性名は、対応するセマンティック規約の整合作業中は変更される可能性があります。

実際に受信するメトリクスと属性は、有効化された機能、プロトコルサポート、属性の選択、および利用可能なランタイムメタデータによって異なります。
互換性の保証と除外事項については、[テレメトリーの互換性に関する取り決め](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/TELEMETRY.md)を参照してください。

OBI は、テレメトリーにスキーマ URL `https://open-telemetry.github.io/opentelemetry-ebpf-instrumentation/schemas/obi/1.0.0` を付与します。
条件付きの名前変更や条件付きの削除、Prometheus 固有の変更の中には、スキーマ変換で表現できないものがあります。

## エクスポートされるメトリクス {#exported-metrics}

| ファミリー       | 名前（OTel）                          | 名前（Prometheus）                            | 型            | 単位        | 説明                                                                                                 |
| ---------------- | ------------------------------------- | --------------------------------------------- | ------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| アプリケーション | `http.client.request.duration`        | `http_client_request_duration_seconds`        | Histogram     | seconds     | クライアント側で計測した HTTP サービス呼び出しの所要時間                                             |
| アプリケーション | `http.client.request.body.size`       | `http_client_request_body_size_bytes`         | Histogram     | bytes       | クライアントによって送信された HTTP リクエストボディのサイズ                                         |
| アプリケーション | `http.client.response.body.size`      | `http_client_response_body_size_bytes`        | Histogram     | bytes       | クライアントによって送信された HTTP レスポンスボディのサイズ                                         |
| アプリケーション | `http.server.request.duration`        | `http_server_request_duration_seconds`        | Histogram     | seconds     | サーバー側で計測した HTTP サービス呼び出しの所要時間                                                 |
| アプリケーション | `http.server.request.body.size`       | `http_server_request_body_size_bytes`         | Histogram     | bytes       | サーバー側で受信された HTTP リクエストボディのサイズ                                                 |
| アプリケーション | `http.server.response.body.size`      | `http_server_response_body_size_bytes`        | Histogram     | bytes       | サーバー側で受信された HTTP レスポンスボディのサイズ                                                 |
| アプリケーション | `rpc.client.call.duration`            | `rpc_client_call_duration_seconds`            | Histogram     | seconds     | クライアント側で計測した RPC サービス呼び出しの所要時間                                              |
| アプリケーション | `rpc.server.call.duration`            | `rpc_server_call_duration_seconds`            | Histogram     | seconds     | サーバー側で計測した RPC サービス呼び出しの所要時間                                                  |
| アプリケーション | `db.client.operation.duration`        | `db_client_operation_duration_seconds`        | Histogram     | seconds     | データベースクライアント操作の所要時間                                                               |
| アプリケーション | `db.server.operation.duration`        | `db_server_operation_duration_seconds`        | Histogram     | seconds     | サーバー側の Redis、Memcached、および SQL 操作の所要時間（実験的）                                   |
| アプリケーション | `messaging.client.operation.duration` | `messaging_client_operation_duration_seconds` | Histogram     | seconds     | Kafka、MQTT、NATS、AMQP などの対応システムにおけるメッセージングクライアント操作の所要時間（実験的） |
| アプリケーション | `messaging.process.duration`          | `messaging_process_duration_seconds`          | Histogram     | seconds     | Kafka、MQTT、NATS、AMQP などの対応システムにおけるメッセージ処理操作の所要時間（実験的）             |
| アプリケーション | `gen_ai.client.operation.duration`    | `gen_ai_client_operation_duration_seconds`    | Histogram     | seconds     | GenAI クライアント操作の所要時間（実験的）                                                           |
| アプリケーション | `gen_ai.client.token.usage`           | `gen_ai_client_token_usage`                   | Histogram     | 1           | 消費された GenAI の入力/出力トークン数（トークンの種類でラベル付け、実験的）                         |
| Go ランタイム    | `go.memory.limit`                     | `go_memory_limit_bytes`                       | Gauge         | bytes       | 計装された Go サービスに構成されたランタイムメモリ上限                                               |
| Go ランタイム    | `go.memory.gc.goal`                   | `go_memory_gc_goal_bytes`                     | Gauge         | bytes       | 現在のガベージコレクションヒープ目標値                                                               |
| Go ランタイム    | `go.memory.gc.cycles`                 | `go_memory_gc_cycles_total`                   | Counter       | cycles      | 完了した Go ガベージコレクションサイクル数                                                           |
| Go ランタイム    | `go.memory.gc.pause.duration`         | `go_memory_gc_pause_duration_seconds`         | Histogram     | seconds     | Stop-the-World ガベージコレクション一時停止時間の累積値                                              |
| Go ランタイム    | `go.memory.used`                      | `go_memory_used_bytes`                        | Gauge         | bytes       | スタックおよびその他のランタイムメモリカテゴリーで使用されているメモリ量                             |
| Go ランタイム    | `go.memory.allocated`                 | `go_memory_allocated_bytes_total`             | Counter       | bytes       | 割り当てられたヒープバイト数の累積値                                                                 |
| Go ランタイム    | `go.memory.allocations`               | `go_memory_allocations_total`                 | Counter       | allocations | ヒープ割り当て回数の累積値                                                                           |
| Go ランタイム    | `go.cpu.time`                         | `go_cpu_time_seconds_total`                   | Counter       | seconds     | 状態別のランタイム CPU 時間の累積値                                                                  |
| Go ランタイム    | `go.goroutine.count`                  | `go_goroutine_count`                          | Gauge         | goroutines  | 現在の goroutine 数                                                                                  |
| Go ランタイム    | `go.processor.limit`                  | `go_processor_limit`                          | Gauge         | threads     | 現在の `GOMAXPROCS` の値                                                                             |
| Go ランタイム    | `go.config.gogc`                      | `go_config_gogc_percent`                      | Gauge         | percent     | 現在の `GOGC` ヒープ目標パーセンテージ                                                               |
| Go ランタイム    | `go.schedule.duration`                | `go_schedule_duration_seconds`                | Histogram     | seconds     | goroutine が実行可能状態から実行中状態になるまでのレイテンシーの累積値                               |
| JVM ランタイム   | `jvm.memory.used`                     | `jvm_memory_used_bytes`                       | Gauge         | bytes       | 現在の JVM 使用メモリ量（メモリの種類とプールでラベル付け）                                          |
| JVM ランタイム   | `jvm.memory.committed`                | `jvm_memory_committed_bytes`                  | Gauge         | bytes       | 現在の JVM コミット済みメモリ量（メモリの種類とプールでラベル付け）                                  |
| JVM ランタイム   | `jvm.memory.limit`                    | `jvm_memory_limit_bytes`                      | Gauge         | bytes       | 現在の JVM メモリ上限（メモリの種類とプールでラベル付け）                                            |
| JVM ランタイム   | `jvm.memory.used_after_last_gc`       | `jvm_memory_used_after_last_gc_bytes`         | Gauge         | bytes       | 直近のガベージコレクション後の JVM 使用メモリ量                                                      |
| .NET ランタイム  | `dotnet.process.cpu.count`            | `dotnet_process_cpu_count`                    | UpDownCounter | CPUs        | プロセッサー数の上書き設定、コンテナのクォータ、アフィニティを反映したランタイムのプロセッサー数     |
| .NET ランタイム  | `dotnet.process.cpu.time`             | `dotnet_process_cpu_time_seconds_total`       | Counter       | seconds     | プロセスの CPU 時間（`cpu.mode` は `user` または `system`）                                          |
| .NET ランタイム  | `dotnet.gc.last_collection.heap.size` | `dotnet_gc_last_collection_heap_size_bytes`   | UpDownCounter | bytes       | 直近のガベージコレクション後のヒープサイズ（断片化による空き領域を含み、ヒープ世代でラベル付け）     |
| Node ランタイム  | `nodejs.eventloop.time`               | `nodejs_eventloop_time_seconds_total`         | Counter       | seconds     | イベントループ時間の累積値（`idle` または `active` でラベル付け）                                    |
| Node ランタイム  | `nodejs.eventloop.utilization`        | `nodejs_eventloop_utilization_ratio`          | Gauge         | 1           | 直近のサンプリング区間におけるイベントループの稼働割合                                               |
| Node ランタイム  | `nodejs.eventloop.delay.min`          | `nodejs_eventloop_delay_min_seconds`          | Gauge         | seconds     | 直近のサンプリング区間におけるイベントループ遅延の最小値                                             |
| Node ランタイム  | `nodejs.eventloop.delay.max`          | `nodejs_eventloop_delay_max_seconds`          | Gauge         | seconds     | 直近のサンプリング区間におけるイベントループ遅延の最大値                                             |
| Node ランタイム  | `nodejs.eventloop.delay.mean`         | `nodejs_eventloop_delay_mean_seconds`         | Gauge         | seconds     | 直近のサンプリング区間におけるイベントループ遅延の平均値                                             |
| Node ランタイム  | `nodejs.eventloop.delay.stddev`       | `nodejs_eventloop_delay_stddev_seconds`       | Gauge         | seconds     | 直近のサンプリング区間におけるイベントループ遅延の標準偏差                                           |
| Node ランタイム  | `nodejs.eventloop.delay.p50`          | `nodejs_eventloop_delay_p50_seconds`          | Gauge         | seconds     | 直近のサンプリング区間におけるイベントループ遅延の 50 パーセンタイル                                 |
| Node ランタイム  | `nodejs.eventloop.delay.p90`          | `nodejs_eventloop_delay_p90_seconds`          | Gauge         | seconds     | 直近のサンプリング区間におけるイベントループ遅延の 90 パーセンタイル                                 |
| Node ランタイム  | `nodejs.eventloop.delay.p99`          | `nodejs_eventloop_delay_p99_seconds`          | Gauge         | seconds     | 直近のサンプリング区間におけるイベントループ遅延の 99 パーセンタイル                                 |
| ネットワーク     | `obi.network.flow.bytes`              | `obi_network_flow_bytes_total`                | Counter       | bytes       | 送信元ネットワークエンドポイントから宛先ネットワークエンドポイントへ送信されたバイト数               |
| ネットワーク     | `obi.network.flow.packets`            | `obi_network_flow_packets_total`              | Counter       | packets     | 送信元ネットワークエンドポイントから宛先ネットワークエンドポイントへ向かう通信で観測されたパケット数 |
| ネットワーク     | `obi.network.inter.zone.bytes`        | `obi_network_inter_zone_bytes_total`          | Counter       | bytes       | クラスター内のクラウド可用性ゾーン間を流れるバイト数（実験的、現在は Kubernetes でのみ利用可能）     |
| ネットワーク     | `obi.stat.tcp.rtt`                    | `obi_stat_tcp_rtt_seconds`                    | Histogram     | seconds     | ネットワークエンドポイント間で観測された TCP ラウンドトリップ時間（RTT）レイテンシー（StatsO11y）    |
| ネットワーク     | `obi.stat.tcp.failed.connections`     | `obi_stat_tcp_failed_connections_total`       | Counter       | 1           | エンドポイント間で失敗した TCP 接続試行の回数（失敗理由でラベル付け、StatsO11y）                     |
| ネットワーク     | `obi.stat.tcp.retransmits`            | `obi_stat_tcp_retransmits_total`              | Counter       | 1           | 接続ごとに観測された TCP 再送数（StatsO11y）                                                         |
| ネットワーク     | `obi.stat.tcp.io`                     | `obi_stat_tcp_io_bytes_total`                 | Counter       | bytes       | TCP 接続および I/O 方向ごとにソケットレイヤーで転送されたバイト数（StatsO11y）                       |

> [!NOTE]
>
> - v0.10.0 では、OpenTelemetry セマンティック規約名である `rpc.client.call.duration` および `rpc.server.call.duration` を採用しています。
>   対応する Prometheus メトリクス名には、表に示すとおり `_call_` が含まれます。
> - v0.12.1 以降、サーバー側の Redis および Memcached の計測値では `db.client.operation.duration` のかわりに `db.server.operation.duration` を使用します。
>   これらのサーバー側計測値をクエリするダッシュボードやアラートを更新してください。

.NET のプロセッサー数とヒープサイズのインストゥルメントは、OTLP では UpDownCounter、Prometheus では Gauge を使用します。

OBI は[スパンメトリクス](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/spanmetricsconnector)と[サービスグラフメトリクス](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/servicegraphconnector)もエクスポートできます。
これらは [`features`](../configure/options/) 構成オプションで有効にできます。

v0.14.0 以降、`application` 機能には HTTP ボディサイズのヒストグラムが含まれます。
RED メトリクスのみが必要な場合は、かわりに `application_red` を使用してください。
また、同じ機能リスト内で `application_red` と `application_sizes` を組み合わせることもできます。
詳しくは[メトリクスのエクスポート機能](../configure/export-data/#metrics-export-features)を参照してください。

HTTP の所要時間とボディサイズのメトリクスには、リクエストが失敗した場合にデフォルトで `error.type` が含まれるようになりました。
対応する Prometheus の時系列には `error_type` ラベルが付与され、リクエストが成功した場合の値は空になります。
以前の時系列を対象としているダッシュボードやアラートを更新してください。
OTLP スパンメトリクスでは、各データポイントに `host.id` が付与されなくなりましたが、リソースおよび `target_info` には引き続き残ります。
OBI の Prometheus エクスポーターには影響ありません。

v0.15.2 以降、データベース操作の所要時間メトリクスにはデフォルトで `db.collection.name` が含まれます。
RPC クライアントの所要時間メトリクスには `server.port` が含まれ、RPC サーバーの所要時間メトリクスでは、リクエストが失敗した場合に `error.type` が含まれます。
メッセージングの所要時間メトリクスは、操作の種類やサブスクリプション名ごとに分かれることもあります。
MQTT SUBSCRIBE では、宛先名のかわりにサブスクリプション名を使用します。
[カーディナリティ](../cardinality/)を見積もる際や既存のクエリを更新する際は、これらのディメンションを確認してください。

[内部メトリクス](#internal-metrics)にある新しいリングバッファーカウンターは、OTLP 経由でも `obi.bpf.ringbuf.writes` および `obi.bpf.ringbuf.write.failures` として利用できます。

## サービスグラフの制限事項 {#service-graph-limitations}

複数の OBI インスタンスから Prometheus サービスグラフメトリクスを統合する場合は、スクレイプ対象の `instance` ラベルまたは同等の外部ラベルを保持してください。
これらのメトリクスには、OBI インスタンスを一意に識別するラベルは含まれていません。

Kubernetes インフォーマーキャッシュに Pod メタデータが存在しない場合や、HTTP 以外の宛先に Kubernetes メタデータがない場合、宛先が `outgoing` として表示されることがあります。
OBI が宛先を Kubernetes Service として解決した場合、その Service を Pod 側で上書きされた OpenTelemetry サービス名や名前空間と照合することはできません。
その結果、同一サービスに対して Kubernetes 名と OpenTelemetry 名の別々のノードがグラフに表示されることがあります。

## OBI メトリクスの属性 {#attributes-of-obi-metrics}

簡潔にするため、この一覧ではメトリクス名と属性名を OTel の `dot.notation` で表記します。
Prometheus エクスポーターを使用する場合、メトリクス名は `underscore_notation` で表記されます。

表示する属性または非表示にする属性を設定するには、[構成ドキュメント](../configure/options/)で `attributes` 配下の `select` セクションを確認してください。

| メトリクス                            | 名前                                                       | デフォルト                                         |
| ------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------- |
| アプリケーション（すべて）            | `http.request.method`                                      | 表示                                               |
| アプリケーション（すべて）            | `http.response.status_code`                                | 表示                                               |
| アプリケーション（すべて）            | `http.route`                                               | `routes` 構成セクションが存在する場合に表示        |
| アプリケーション（すべて）            | `k8s.daemonset.name`                                       | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.deployment.name`                                      | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.namespace.name`                                       | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.node.name`                                            | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.owner.name`                                           | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.pod.name`                                             | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.container.name`                                       | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.pod.start_time`                                       | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.pod.uid`                                              | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.replicaset.name`                                      | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.statefulset.name`                                     | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `k8s.cluster.name`                                         | Kubernetes メタデータが有効な場合に表示            |
| アプリケーション（すべて）            | `container.id`                                             | Docker メタデータが有効な場合に表示                |
| アプリケーション（すべて）            | `container.name`                                           | Docker メタデータが有効な場合に表示                |
| アプリケーション（すべて）            | `cloud.provider`                                           | クラウドメタデータが有効な場合に表示               |
| アプリケーション（すべて）            | `cloud.platform`                                           | クラウドメタデータが有効な場合に表示               |
| アプリケーション（すべて）            | `cloud.region`                                             | クラウドメタデータが有効な場合に表示               |
| アプリケーション（すべて）            | `cloud.account.id`                                         | クラウドメタデータが有効な場合に表示               |
| アプリケーション（すべて）            | `cloud.availability_zone`                                  | クラウドメタデータが有効な場合に表示               |
| アプリケーション（すべて）            | `cloud.resource_id`                                        | クラウドメタデータが有効な場合に表示（Azure のみ） |
| アプリケーション（すべて）            | `host.id`                                                  | クラウドメタデータが有効な場合に表示               |
| アプリケーション（すべて）            | `host.type`                                                | クラウドメタデータが有効な場合に表示               |
| アプリケーション（すべて）            | `host.image.id`                                            | クラウドメタデータが有効な場合に表示（AWS のみ）   |
| アプリケーション（すべて）            | `gcp.gce.instance.name`                                    | クラウドメタデータが有効な場合に表示（GCP のみ）   |
| アプリケーション（すべて）            | `gcp.gce.instance.hostname`                                | クラウドメタデータが有効な場合に表示（GCP のみ）   |
| アプリケーション（すべて）            | `service.name`                                             | 表示                                               |
| アプリケーション（すべて）            | `service.namespace`                                        | 表示                                               |
| アプリケーション（すべて）            | `target.instance`                                          | 表示                                               |
| アプリケーション（すべて）            | `url.path`                                                 | 非表示                                             |
| アプリケーション（クライアント）      | `server.address`                                           | 非表示                                             |
| アプリケーション（クライアント）      | `server.port`                                              | 非表示                                             |
| アプリケーション `rpc.*`              | `rpc.response.status_code`                                 | 表示                                               |
| アプリケーション `rpc.*`              | `rpc.method`                                               | 表示                                               |
| アプリケーション `rpc.*`              | `rpc.system.name`                                          | 表示                                               |
| `rpc.client.call.duration`            | `server.port`                                              | 表示                                               |
| `rpc.server.call.duration`            | `error.type`                                               | 失敗したリクエストで表示                           |
| アプリケーション（サーバー）          | `client.address`                                           | 非表示                                             |
| `obi.network.flow.bytes`              | `obi.ip`                                                   | 非表示                                             |
| `db.client.operation.duration`        | `db.operation.name`                                        | 表示                                               |
| `db.client.operation.duration`        | `db.collection.name`                                       | 表示                                               |
| `db.server.operation.duration`        | `db.operation.name`                                        | 表示                                               |
| `db.server.operation.duration`        | `db.collection.name`                                       | 表示                                               |
| `messaging.client.operation.duration` | `messaging.system`                                         | 表示                                               |
| `messaging.client.operation.duration` | `messaging.destination.name`                               | 表示                                               |
| `messaging.client.operation.duration` | `messaging.operation.type`                                 | 表示                                               |
| `messaging.client.operation.duration` | `messaging.destination.subscription.name`                  | 存在する場合に表示                                 |
| `messaging.process.duration`          | `messaging.system`                                         | 表示                                               |
| `messaging.process.duration`          | `messaging.destination.name`                               | 表示                                               |
| `messaging.process.duration`          | `messaging.destination.subscription.name`                  | 存在する場合に表示                                 |
| `obi.network.flow.bytes`              | `client.port`                                              | 非表示                                             |
| `obi.network.flow.bytes`              | `direction`                                                | 表示                                               |
| `obi.network.flow.bytes`              | `dst.address`                                              | 非表示                                             |
| `obi.network.flow.bytes`              | `dst.cidr`                                                 | `cidrs` 構成セクションが存在する場合に表示         |
| `obi.network.flow.bytes`              | `dst.name`                                                 | 非表示                                             |
| `obi.network.flow.bytes`              | `dst.port`                                                 | 非表示                                             |
| `obi.network.flow.bytes`              | `dst.zone`（Kubernetes のみ）                              | 非表示                                             |
| `obi.network.flow.bytes`              | `iface`                                                    | 非表示                                             |
| `obi.network.flow.bytes`              | `k8s.cluster.name`                                         | Kubernetes が有効な場合に表示                      |
| `obi.network.flow.bytes`              | `k8s.dst.name`                                             | 非表示                                             |
| `obi.network.flow.bytes`              | `k8s.dst.namespace`                                        | Kubernetes が有効な場合に表示                      |
| `obi.network.flow.bytes`              | `k8s.dst.node.ip`                                          | 非表示                                             |
| `obi.network.flow.bytes`              | `k8s.dst.node.name`                                        | 非表示                                             |
| `obi.network.flow.bytes`              | `k8s.dst.owner.type`                                       | Kubernetes が有効な場合に表示                      |
| `obi.network.flow.bytes`              | `k8s.dst.type`                                             | 非表示                                             |
| `obi.network.flow.bytes`              | `k8s.dst.owner.name`                                       | Kubernetes が有効な場合に表示                      |
| `obi.network.flow.bytes`              | `k8s.src.name`                                             | 非表示                                             |
| `obi.network.flow.bytes`              | `k8s.src.namespace`                                        | Kubernetes が有効な場合に表示                      |
| `obi.network.flow.bytes`              | `k8s.src.node.ip`                                          | 非表示                                             |
| `obi.network.flow.bytes`              | `k8s.src.owner.name`                                       | Kubernetes が有効な場合に表示                      |
| `obi.network.flow.bytes`              | `k8s.src.owner.type`                                       | Kubernetes が有効な場合に表示                      |
| `obi.network.flow.bytes`              | `k8s.src.type`                                             | 非表示                                             |
| `obi.network.flow.bytes`              | `server.port`                                              | 非表示                                             |
| `obi.network.flow.bytes`              | `src.address`                                              | 非表示                                             |
| `obi.network.flow.bytes`              | `src.cidr`                                                 | `cidrs` 構成セクションが存在する場合に表示         |
| `obi.network.flow.bytes`              | `src.name`                                                 | 非表示                                             |
| `obi.network.flow.bytes`              | `src.port`                                                 | 非表示                                             |
| `obi.network.flow.bytes`              | `src.zone`（Kubernetes のみ）                              | 非表示                                             |
| `obi.network.flow.bytes`              | `transport`                                                | 非表示                                             |
| `obi.network.flow.bytes`              | `network.type`                                             | 非表示                                             |
| `obi.network.flow.bytes`              | `network.protocol.name`                                    | 非表示                                             |
| `obi.network.flow.bytes`              | `src.country`                                              | `geoip` 構成セクションが存在する場合に表示         |
| `obi.network.flow.bytes`              | `src.asn`                                                  | `geoip` 構成セクションが存在する場合に表示         |
| `obi.network.flow.bytes`              | `dst.country`                                              | `geoip` 構成セクションが存在する場合に表示         |
| `obi.network.flow.bytes`              | `dst.asn`                                                  | `geoip` 構成セクションが存在する場合に表示         |
| `obi.stat.tcp.rtt`                    | `obi.ip`                                                   | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `src.address`                                              | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `dst.address`                                              | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `src.port`                                                 | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `dst.port`                                                 | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `src.name`                                                 | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `dst.name`                                                 | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `src.zone`                                                 | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `dst.zone`                                                 | 非表示                                             |
| `obi.stat.tcp.rtt`                    | `network.tcp.handshake.role`                               | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `obi.ip`                                                   | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `src.address`                                              | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `dst.address`                                              | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `src.port`                                                 | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `dst.port`                                                 | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `src.name`                                                 | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `dst.name`                                                 | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `src.zone`                                                 | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `dst.zone`                                                 | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `reason`                                                   | 非表示                                             |
| `obi.stat.tcp.failed.connections`     | `network.tcp.handshake.role`                               | 非表示                                             |
| `obi.stat.tcp.retransmits`            | 送信元と宛先それぞれのアドレス、ポート、名前、ゾーンの属性 | 非表示                                             |
| `obi.stat.tcp.io`                     | 送信元と宛先それぞれのアドレス、ポート、名前、ゾーンの属性 | 非表示                                             |
| `obi.stat.tcp.io`                     | `network.io.direction`                                     | 表示                                               |
| トレース（HTTP）                      | `url.query`                                                | クエリ文字列が存在する場合に表示                   |
| トレース（GraphQL）                   | `graphql.document`                                         | 非表示                                             |
| トレース（SQL、Redis）                | `db.query.text`                                            | 非表示                                             |

> [!NOTE]
>
> `obi.network.inter.zone.bytes` メトリクスは `obi.network.flow.bytes` と同じ属性セットをサポートしますが、`k8s.cluster.name`、`src.zone`、`dst.zone` を除き、すべてデフォルトで非表示です。
>
> `obi.network.flow.packets` メトリクスは `obi.network.flow.bytes` と同じ属性とデフォルト設定をサポートします。
> JVM メモリメトリクスには `jvm.memory.type` および `jvm.memory.pool.name` が含まれます。
> `nodejs.eventloop.time` メトリクスには `nodejs.eventloop.state` が含まれ、値は `idle` または `active` です。

## 内部メトリクス {#internal-metrics}

> [!WARNING]
>
> OBI v0.12.1 では、4 つの内部 OTLP メトリクス名から Prometheus 形式の接尾辞が削除されました。
> OTLP クエリのメトリクス名を次のように更新してください。
>
> - `obi.bpf.map.entries_total` → `obi.bpf.map.entries`
> - `obi.bpf.map.max_entries_total` → `obi.bpf.map.max_entries`
> - `obi.bpf.network.packets.total` → `obi.bpf.network.packets`
> - `obi.bpf.network.ignored.packets.total` → `obi.bpf.network.ignored.packets`
>
> 対応する Prometheus カウンター名は変更されません。
> Prometheus ゲージ名は `obi_bpf_map_entries` および `obi_bpf_map_max_entries` になります。

OBI では、[内部メトリクスを Prometheus 形式で報告するように構成](../configure/internal-metrics-reporter/)できます。

| 名前                                    | 型         | 説明                                                                                    |
| --------------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| `obi_ebpf_tracer_flushes`               | Histogram  | eBPF トレーサーから次のパイプラインステージへフラッシュされた各グループ内のトレース数   |
| `obi_otel_metric_exports_total`         | Counter    | リモート OTel コレクターへ送信された各バッチ内のメトリクス数                            |
| `obi_otel_metric_export_errors_total`   | CounterVec | 失敗した OTel メトリクスエクスポートのエラー数（エラーの種類別）                        |
| `obi_otel_trace_exports_total`          | Counter    | リモート OTel コレクターへ送信された各バッチ内のトレース数                              |
| `obi_otel_trace_export_errors_total`    | CounterVec | 失敗した OTel トレースエクスポートのエラー数（エラーの種類別）                          |
| `obi_prometheus_http_requests_total`    | CounterVec | Prometheus スクレイプエンドポイントへのリクエスト数（HTTP ポートとパス別）              |
| `obi_bpf_network_ignored_packets_total` | Counter    | フロー集計前に OBI ネットワークフィルターによって破棄されたネットワークパケットの数     |
| `obi_bpf_ringbuf_writes_total`          | CounterVec | 各リングバッファーへの書き込み試行回数（`bpf_map_name` でラベル付け）                   |
| `obi_bpf_ringbuf_write_failures_total`  | CounterVec | リングバッファーが満杯で失敗した書き込み回数（`bpf_map_name` でラベル付け）             |
| `obi_instrumented_processes`            | GaugeVec   | OBI によって計装されたプロセス（プロセス名付き）                                        |
| `obi_internal_build_info`               | GaugeVec   | OBI バイナリのバージョン情報（ビルド時刻とコミットハッシュを含む）                      |
| `obi_avoided_services`                  | GaugeVec   | OpenTelemetry SDK からのエクスポートを検出した後に OBI がテレメトリーを抑制したサービス |
