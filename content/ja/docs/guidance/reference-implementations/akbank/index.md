---
title: 'Akbank: オンプレミスの銀行プラットフォーム全体での OpenTelemetry'
linkTitle: Akbank
default_lang_commit: c056094bded3bd5794319005aad71bfda3c374be
# prettier-ignore
cSpell:ignore: Akbank atilsensalduz Atıl Cenk cilcenk Cirit ContribFest Emrullah emrullahcirit exemplars inhouse loadbalancing OperatorHub otelbin sattributes Sensalduz spanmetrics WildFly Çil
---

By [Cenk Çil](https://github.com/cilcenk) (Akbank),
[Emrullah Cirit](https://github.com/emrullahcirit) (Akbank),
[Atıl Sensalduz](https://github.com/atilsensalduz) (Akbank) | December 13, 2026

Akbank はトルコ最大級の民間銀行です。
デジタルチャネル（モバイルバンキング、インターネットバンキング、支店システム、融資、決済）は、複数リージョンにまたがる複数のオンプレミス Red Hat OpenShift および Kubernetes クラスター上で、1,000超の個別サービスとして稼働しています。
構成は、JBoss EAP / WildFly および Spring 上の Java バックエンドフォーフロントエンド（BFF）サービス、.NET Core や Python などの他言語サービス、そしてコードの変更やリビルドができないサードパーティベンダーから購入したアプリケーションが混在しています。

現在、これらのサービスを実行する**20,000超の本番環境でのPod** が OpenTelemetry で計装されています。

銀行規制がオブザーバビリティに関するあらゆる判断に影響を及ぼします。
テレメトリーには顧客情報やトランザクションのコンテキストが含まれるため、プラットフォームはオンプレミスの**切断された環境**で稼働しています。
クラスターにはインターネットアクセスがなく、収集からストレージ、分析に至るまで、すべてのコンポーネントが銀行自身のネットワーク内で動作しています。

## 組織構造 {#organizational-structure}

Akbank には約2,000人の開発者がいます。
オブザーバビリティは SRE チームが一元的に管理しています。
SRE チームは OpenTelemetry Operator、コレクターの各階層、および社内開発バックエンドを運用し、計装のデフォルト設定を管理しています。
アプリケーションチームは、コードを変更することなくトレース、メトリクス、相関付きのログを取得できます。
ベンダー製品、.NET、その他の言語のワークロードは Pod アノテーションによってオンボーディングされます。

## 環境と規模 {#environment-and-scale}

| 項目                           | 詳細                                                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| インフラストラクチャ           | オンプレミスかつ切断された環境（インターネットアクセスなし）: Red Hat OpenShift および Kubernetes、複数リージョンにまたがる数十のクラスター |
| 計装対象言語                   | Java BFF サービス（JBoss EAP / WildFly、Spring）、その他の言語（.NET Core、Python など）、サードパーティベンダーアプリケーション            |
| サービス数                     | 1,000超の個別サービス: Java BFF サービス、その他の言語（.NET Core、Python など）、ベンダー製品                                              |
| 計装済み Pod                   | 20,000超の本番環境のPod が OpenTelemetry で計装                                                                                             |
| 規模                           | テイルサンプリング後でも1日あたり数十億スパン                                                                                               |
| コレクターフリート             | すべてのクラスターのすべてのノードに DaemonSet エージェント、中央クラスターにロードバランシング用の約20 Pod とゲートウェイ用の約30 Pod      |
| オブザーバビリティバックエンド | トレースバックエンド、メトリクスバックエンド、ログバックエンド、およびトレース・メトリクス・ログ用の社内開発バックエンド                    |

## OpenTelemetry を採用した理由 {#why-opentelemetry}

OpenTelemetry 導入前、銀行のテレメトリーは識別子を共有しない複数のツールに分断されていました。
アプリケーションログはあるシステムに、メトリクスは別のスタックにあり、トレーシングにはライセンスでホスト数が制限された商用 APM 製品を使用していました。
一部の Pod でしかそのエージェントが動作していなかったため、監視されていないホストを通過するリクエストはトレースが途切れ、トランザクションをエンドツーエンドで追跡することはできませんでした。
インシデント対応の通話はしばしば「何が壊れているか」ではなく「どのシステムにデータがあるか」から始まり、各ツールには独自のエージェントとライセンス条件があるため、バックエンドを変更するにはアプリケーションの再計装が必要でした。

SRE チームが求めていたのは以下の3つでした。

- 数千のアプリケーションの計装が特定のバックエンドに依存しないよう、トレース、メトリクス、ログの共通のワイヤーフォーマット。
- レガシーなアプリケーションサーバー、ベンダーアプリケーション、Oracle のアプリケーションエラーテーブルなど、銀行がすぐには変更できない箇所も含めた、あらゆる場所でのトレースコンテキスト。
- インターネットアクセスなしで、すべてオンプレミスで動作できるコンポーネント。

OpenTelemetry は、ゼロコード計装と OTLP によって最初の2つを実現し、すべてのコンポーネントが銀行自身のクラスター内で動作するため3つ目も満たしました。
計装がホスト単位のライセンスに依存しなくなったため、すべてのサービスが計装されています。
1,000超の個別サービスにまたがる20,000超の本番環境のPod が OTLP でテレメトリーを送信しており、API ゲートウェイからデータベース、メインフレーム、メッセージキューに至るまでトレースが完全に繋がっています。

## 使用している OpenTelemetry コンポーネント {#opentelemetry-components-in-use}

### SDK と計装 {#sdks-and-instrumentation}

計装はゼロコード自動計装と手動計装の組み合わせです。

- **Java（BFF サービス）：** JBoss EAP / WildFly および Spring アプリケーション上の [OpenTelemetry Java エージェント](/docs/zero-code/java/agent/)を、最初のフェーズではコード変更なしで使用しています。
  エージェント JAR をアプリケーションイメージに追加し、`-javaagent` JVM フラグで有効化しています。
  これが銀行の Java アプリケーションがトレースとメトリクスの送信を開始した方法です。
  HTTP サーバーとクライアント、JDBC、JMS、Kafka はエージェントの計装でカバーされています。
- **.NET、その他の言語、ベンダーアプリケーション：** OpenTelemetry Operator が `Instrumentation` リソースとネームスペースまたはデプロイメントレベルのアノテーションにより、ゼロコードの[自動計装を注入](/docs/platforms/kubernetes/operator/automatic/)します。
  Operator は init コンテナを通じて計装ライブラリを追加します。
  これにより、すべてのベンダーにコード変更を依頼することなく、リビルドできないアプリケーションもカバーすることが可能になりました。
- **エントリポイント：** クライアントリクエストが最初に銀行のシステムに入る API ゲートウェイも計装されています。
  そのため、トレースはゲートウェイから始まり、BFF サービスやその背後のマイクロサービスを通じて、データベース、メインフレーム、メッセージキューへの呼び出しまで繋がります。
- **手動計装：** バッチジョブ、メッセージコンシューマー、長いトランザクションの内部ステップなど、自動計装ではビジネスフローが見えない箇所では、チームがエージェントの上に OpenTelemetry API を使ってスパンと属性を追加しています。
- **リソース属性：** `service.name`、`service.namespace`、`service.version`、`deployment.environment.name`、および `k8s.*` 属性が一貫して設定されているため、すべてのシグナルをチーム、クラスター、リリースに紐付けることができます。
- **ログ相関：** Java エージェントがロギングコンテキストに `trace_id` と `span_id` を注入するため、トレース自体がサンプリングされなかった場合でも、すべてのログ行をそのトレースと結合できます。

### OpenTelemetry コレクター {#opentelemetry-collector}

コレクターは3つの階層で稼働しています。
すべてのクラスターに[エージェント](/docs/collector/deploy/agent/)、中央クラスターにロードバランシング階層と[ゲートウェイ](/docs/collector/deploy/gateway/)階層があります。

1. **エージェント：** すべてのクラスターのすべてのノード上の DaemonSet です。
   アプリケーションはノードローカルのエンドポイントに OTLP を送信します。
   エージェントはソースに近い場所で最もコスト効率の良い処理を行います。
   - ヘルスチェック、readiness チェック、liveness チェック、actuator、メトリクスのスクレイプ、Swagger、favicon などのノイズスパンを、ネットワークを経由する前にドロップします。
   - [`k8sattributes`](/docs/platforms/kubernetes/collector/components/#kubernetes-attributes-processor) により Kubernetes メタデータ（Pod、ノード、ネームスペース、デプロイメント、コンテナイメージとタグ）を追加し、2つの**チームオーナーシップ Pod ラベル**（開発チームと SRE チーム）をすべてのスパンにコピーします。
     これにより、すべてのトレースがチームに帰属されます。
   - シークレットを含む可能性がある `process.command_line` / `process.command_args` を削除します。
   - Kafka メッセージキーからビジネスコード（ファンクションコード、チャネルコード）をスパン属性に抽出します。
2. **ロードバランシング階層：** 中央クラスターの Deployment で、[`loadbalancing` エクスポーター][lb-exporter]を `routing_key: traceID` とゲートウェイのヘッドレス Service 上の `k8s` リゾルバーで実行します。
   これにより、どのクラスター、ノード、サービスが生成したスパンであっても、同一トレースのすべてのスパンが同じゲートウェイ Pod に到達します。
3. **ゲートウェイ：** 中央クラスターの Deployment で、各トレースの全体を把握します。
   スパンメトリクスの導出、バックエンドごとのテイルサンプリングの適用、高カーディナリティ属性の削除、エクスポートを行います。

トレースのみがトレース対応ルーティングを必要とするため、メトリクスはエージェントからゲートウェイ階層に直接送信されます。
ログはコレクターを経由しません。
既存のログパイプラインを通じてログバックエンドに直接流れ続け、Java エージェントがすべてのログ行に付与する `trace_id` によってトレースと結合されます。

アプリケーションはノードローカルのエンドポイントしか知らないため、サンプリング、処理、エクスポートの設定変更は数千のデプロイメントに触れることなく一箇所で行えます。

### OpenTelemetry Operator {#opentelemetry-operator}

[Operator](/docs/platforms/kubernetes/operator/) は Helm チャートでインストールされます（OpenShift では OperatorHub も選択肢です）。
.NET、その他の言語、ベンダーワークロードの自動計装の注入を管理します。
コレクター自体は [OpenTelemetry Collector Helm チャート](/docs/platforms/kubernetes/helm/collector/)でデプロイされます。

### その他のコンポーネント {#other-components}

銀行はトレース、メトリクス、ログ用に社内開発バックエンドも運用しています。
これはゲートウェイ階層の背後にあるオブザーバビリティバックエンドの1つで、OTLP でトレースを受信し、メトリクスバックエンドからメトリクスを読み取ります。
そこでトレースを開くと Trace、Logs、Metrics のタブがあり、同じリクエストに属するログと Pod メトリクスがスパンの横に表示されます。
以下のスクリーンショットは、合成データを使用したデモ環境でのこのビューを示しています。

![社内開発バックエンドのトレースビュー: 9つのサービスにまたがる送金リクエストがウォーターフォールで表示され、Trace、Logs、Metrics のタブがある](trace-view.png)

## アーキテクチャ {#architecture}

```mermaid
---
config:
  flowchart:
    curve: basis
---
flowchart LR
  subgraph Workloads["ワークロード"]
    direction TB
    GW["fa:fa-door-open<br/>API ゲートウェイ<br/>クライアントエントリポイント"]:::node
    J["fab:fa-java<br/>Java BFF サービス<br/>OTel Java エージェント"]:::node
    N["fa:fa-cubes<br/>.NET、その他の言語<br/>およびベンダーアプリ<br/>Operator 注入"]:::node
  end
  subgraph edge["すべてのクラスター、ノードごと"]
    A["fa:fa-shuffle<br/>エージェントコレクター<br/>DaemonSet"]:::node
  end
  subgraph central["中央クラスター"]
    direction TB
    LB["fa:fa-scale-balanced<br/>ロードバランシングコレクター<br/>トレース ID でルーティング"]:::node
    G["fa:fa-filter<br/>ゲートウェイコレクター<br/>スパンメトリクス +<br/>バックエンドごとのテイルサンプリング"]:::node
  end
  T[("fa:fa-diagram-project<br/>トレースバックエンド")]:::store
  C[("fa:fa-magnifying-glass<br/>社内開発バックエンド")]:::store
  M[("fa:fa-chart-line<br/>メトリクスバックエンド")]:::store
  E[("fa:fa-file-lines<br/>ログバックエンド<br/>ログ、trace_id でキー付け")]:::store

  J L_J_A@== OTLP ==> A
  N L_N_A@== OTLP ==> A
  A L_A_LB@== traces ==> LB
  LB L_LB_G@== traces ==> G
  A L_A_G@== metrics ==> G
  G L_G_T@== traces ==> T
  G L_G_C@== traces ==> C
  G L_G_M@== metrics ==> M
  M L_M_C@-. "PromQL 経由のメトリクス" .-> C
  J L_J_E@-. "trace_id 付きログ" .-> E
  N L_N_E@-.-> E
  T L_T_C@-. "トレースフォールバック" .-> C
  E L_E_C@-. "trace_id によるログ" .-> C
  GW L_GW_A@== OTLP ==> A
  GW -- リクエスト --> J

  classDef node fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
  classDef store fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
  style Workloads fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  style edge fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  style central fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  linkStyle 0,1,13 stroke:#94a3b8, fill:none, stroke-width:3px
  linkStyle 2,3,5,6 stroke:#a3e635, fill:none, stroke-width:3px
  linkStyle 4,7 stroke:#7dd3fc, fill:none, stroke-width:3px
  linkStyle 9,10 stroke:#fbbf24, fill:none, stroke-width:3px
  linkStyle 8,11,12 stroke:#c4b5fd, fill:none, stroke-width:3px
  linkStyle 14 stroke:#64748b, fill:none, stroke-width:1.5px

  L_J_A@{ animation: fast }
  L_N_A@{ animation: fast }
  L_A_LB@{ animation: fast }
  L_LB_G@{ animation: fast }
  L_A_G@{ animation: fast }
  L_G_T@{ animation: fast }
  L_G_C@{ animation: fast }
  L_G_M@{ animation: fast }
  L_M_C@{ animation: slow }
  L_J_E@{ animation: slow }
  L_N_E@{ animation: slow }
  L_T_C@{ animation: slow }
  L_E_C@{ animation: slow }
  L_GW_A@{ animation: fast }
```

細い灰色の矢印は API ゲートウェイから BFF サービスへのリクエストパスを示しています。
色付きのアニメーション矢印はテレメトリーを示しています。
灰色がワークロードからの OTLP、緑がトレース、青がメトリクス、黄色がログ、紫が社内開発バックエンドの読み取りです。

各トレースバックエンドはそれぞれ独自のサンプリング済みストリームを受信します（以下を参照）。

### デプロイメントとライフサイクル管理 {#deployment-and-lifecycle-management}

SRE チームは OpenTelemetry Operator とすべての3つのコレクター階層を、Argo CD による GitOps を通じて Helm チャートでデプロイしています。
Operator とエージェント階層はすべてのクラスターに、ロードバランシング階層とゲートウェイ階層は中央クラスターにデプロイされます。
サンプリング、処理、エクスポートの変更は GitOps リポジトリへのプルリクエストで行われ、Argo CD がクラスターごとに適用します。
アプリケーションのデプロイメントに触れる必要はありません。
コレクターとエージェントのバージョンは毎月アップグレードされ、同じ GitOps フローを通じて行われます。
新しいイメージタグへの変更はプルリクエストで行い、Argo CD がクラスターごとにロールアウトします。

### サンプリングとデータガバナンス {#sampling-and-data-governance}

サンプリングは[テイルベース](/docs/concepts/sampling/#tail-sampling)であり、ゲートウェイ階層でのみ行われます。
ロードバランシング階層がトレース ID でルーティングするため、保持するか破棄するかの判定はフラグメント単位ではなく、完全なトレースごとに一度だけ行われます。

異なるバックエンドはデータの異なる割合を必要とするため、ゲートウェイは一度だけサンプリングするのではありません。
受信トレースは `forward` コネクターで終わる単一のパイプラインに入り、そこからバックエンドごとに1つのパイプラインに分岐し、それぞれが独自の [`tail_sampling` プロセッサー][tailsample-processor]を持ちます。

- **社内開発バックエンド：** エラーを含むトレースは常に保持し、さらに5%の確率でトレースをサンプリングします。
  1つの既知のノイズの多いサービスはドロップされます。
- **トレースバックエンド：** ほとんどのサービスは100%。
  最もボリュームの多いモバイルパスのサービスは10%に加えてすべてのエラー。
  バッチサービスファミリは書き込み時（`db.operation = UPDATE`）のみ。
  ノイズの多い外部ホストグループからの非エラートレースはドロップされます。

**サンプリング前のスパンメトリクス。** 同じ `forward` コネクターは [`spanmetrics` コネクター][spanmetrics-connector]にもスパンを送り、`spanmetrics` コネクターはサンプリング判定の前に**すべての**スパンからリクエストレート、エラー、レイテンシのヒストグラム（`http.request.method`、`http.response.status_code`、`http.route`、`server.address`）を算出します。
そのため、保存されるトレースの割合が一部であっても、ダッシュボードとアラートは正確なままです。
コネクターは exemplar も付与するため、各レイテンシのヒストグラムにはサンプルリクエストのトレース ID が含まれます。
メトリクスはサンプリング前に算出されるため、exemplar は保持されなかったトレースを指すことがあります。
独自のディメンションを持つ別々の `spanmetrics` インスタンスが、追加のディメンション（たとえばあるドメインの `db.name`）を必要とするチームに対応しており、フィルタープロセッサーを使用して各インスタンスの入力を小さく保っています。

**カーディナリティとボリューム。** ゲートウェイはエクスポート前に `service.instance.id`、`messaging.kafka.message.offset`、`thread.id` を削除し、`routing` コネクターが `service.name` に基づいてメトリクスを適切なメトリクスバックエンドに送信します。
すべての階層で `batch` の前に `memory_limiter` が実行されます。

サンプリングされなかったトレースのギャップを埋めるものが2つあります。

- **トレース ID でキー付けされたログ。** ログ行はトレースが保持されたかどうかに関係なく `trace_id` を持つため、ログはまずトレース ID で検索され、スパンの存在はオプションとして扱われます。
- **Oracle のアプリケーションエラーテーブル。** 多くのアプリケーションがビジネスエラーや技術エラーを Oracle テーブルに書き込みます。
  トレース ID がそれらの行に追加されたことで、エラーコードから正確なリクエスト、そのスパン、ログをたどれるようになりました。

## 設定 {#configuration}

### SDK の設定 {#sdk-configuration}

各アプリケーションネームスペースには、Operator により注入される .NET、その他の言語、ベンダーワークロード用の `Instrumentation` リソースがあります。
以下の抜粋は本番環境のマニフェストから簡略化したものです。
イメージは内部レジストリにミラーリングされており、Go、Node.js、Python、Apache HTTPD、NGINX のセクションは省略されています。
Java BFF サービスは、同じエクスポーターエンドポイント、プロトコル、プロパゲーターで OpenTelemetry Java エージェントを使用しています。

SDK はすべてのトレースを保持します（`parentbased_always_on`）。
サンプリング判定はトレース全体が見える状態のゲートウェイで後から行われるためです。
SDK のログエクスポーターはオフになっています（`OTEL_LOGS_EXPORTER=none`）。
ログは既存のログパイプラインを通じて流れ続け、`trace_id` によってトレースと結合されるためです。

```yaml
apiVersion: opentelemetry.io/v1alpha1
kind: Instrumentation
metadata:
  name: <namespace>-instrumentation
  namespace: <namespace>
spec:
  exporter:
    endpoint: http://$(OTEL_NODE_IP):4317 # ノードローカルのエージェントコレクター
  propagators: [tracecontext, baggage]
  sampler:
    type: parentbased_always_on # サンプリングはゲートウェイで実施
  java:
    image: registry.example.internal/open-telemetry/opentelemetry-operator/autoinstrumentation-java:2.20.0
    env:
      - { name: OTEL_EXPORTER_OTLP_PROTOCOL, value: grpc }
      - { name: OTEL_LOGS_EXPORTER, value: none } # ログは既存のパイプラインを使用
    resources:
      limits: { cpu: 500m, memory: 256Mi }
      requests: { cpu: 50m, memory: 64Mi }
  dotnet:
    image: registry.example.internal/open-telemetry/opentelemetry-operator/autoinstrumentation-dotnet:1.8.0
    env:
      - { name: OTEL_EXPORTER_OTLP_PROTOCOL, value: grpc }
      - { name: OTEL_LOGS_EXPORTER, value: none }
    resourceRequirements:
      limits: { cpu: 500m, memory: 256Mi }
      requests: { cpu: 50m, memory: 128Mi }
```

### コレクターの設定 {#collector-configuration}

以下の抜粋は本番環境の Helm values から簡略化したものです。
エンドポイントとサービス名はプレースホルダーに置き換えられており、`health_check`、セルフテレメトリー、重複パイプラインは省略されています。
OTelBin のリンクは Helm の `mode` キーなしの同じ設定を表示するため、プレーンなコレクター設定として検証できます。

#### エージェント（DaemonSet） {#agent-daemonset}

このパイプラインは [OTelBin][agent-otelbin] でも確認できます。

<details>
<summary>エージェントコレクターの設定（簡略化）</summary>

```yaml
mode: daemonset
config:
  receivers:
    otlp:
      protocols:
        grpc: { endpoint: 0.0.0.0:4317 }
        http: { endpoint: 0.0.0.0:4318 }
  processors:
    memory_limiter:
      { check_interval: 5s, limit_percentage: 80, spike_limit_percentage: 25 }
    filter/noise: # ノードでヘルスチェック / スクレイプのノイズをドロップ
      error_mode: ignore
      traces:
        span:
          - IsMatch(attributes["http.route"], ".*(health|actuator|metrics).*")
          - IsMatch(attributes["url.path"],
            ".*(actuator|metrics|prometheus|swagger|favicon).*")
    resource/delete: # コマンドラインにシークレットが含まれる可能性がある
      attributes:
        - { key: process.command_line, action: delete }
        - { key: process.command_args, action: delete }
    attributes/kafka_key: # Kafka メッセージキーからビジネスコードを抽出
      actions:
        - key: messaging.kafka.message.key
          pattern: ^(?P<function_code>[^|]+)
          action: extract
    k8sattributes:
      extract:
        metadata:
          [
            k8s.pod.name,
            k8s.node.name,
            k8s.namespace.name,
            k8s.deployment.name,
            container.image.name,
            container.image.tag,
          ]
        labels: # すべてのスパンにチームオーナーシップを付与
          - { tag_name: dev-team, key: dev-team, from: pod }
          - { tag_name: sre-team, key: sre-team, from: pod }
    batch: { send_batch_size: 4096, send_batch_max_size: 32768, timeout: 5s }
  exporters:
    otlphttp/lb: # トレース -> ロードバランシング階層
      endpoint: ${env:LB_COLLECTOR_ENDPOINT}
      sending_queue: { enabled: true, num_consumers: 10, queue_size: 500000 }
    otlphttp/gateway: # メトリクス -> ゲートウェイに直接
      endpoint: ${env:GATEWAY_COLLECTOR_ENDPOINT}
      sending_queue: { enabled: true, num_consumers: 10, queue_size: 500000 }
  service:
    pipelines:
      traces:
        receivers: [otlp]
        processors:
          [
            memory_limiter,
            filter/noise,
            resource/delete,
            attributes/kafka_key,
            k8sattributes,
            batch,
          ]
        exporters: [otlphttp/lb]
      metrics:
        receivers: [otlp]
        processors: [memory_limiter, resource/delete, batch]
        exporters: [otlphttp/gateway]
```

</details>

#### ロードバランシング階層（Deployment） {#load-balancing-tier-deployment}

このパイプラインは [OTelBin][lb-otelbin] でも確認できます。

<details>
<summary>ロードバランシングコレクターの設定（簡略化）</summary>

```yaml
mode: deployment
config:
  receivers:
    otlp:
      protocols:
        grpc: { endpoint: 0.0.0.0:4317 }
        http: { endpoint: 0.0.0.0:4318 }
  exporters:
    loadbalancing/traces:
      routing_key: traceID # 同一トレースのすべてのスパン -> 同じゲートウェイ Pod
      protocol:
        otlp:
          tls: { insecure: true }
          timeout: 15s
          sending_queue: { enabled: true, num_consumers: 20, queue_size: 3000 }
          retry_on_failure:
            {
              enabled: true,
              initial_interval: 5s,
              max_interval: 30s,
              max_elapsed_time: 60s,
            }
      resolver:
        k8s:
          service: otel-gateway-collector-headless
          ports: [4317]
  processors:
    memory_limiter:
      { check_interval: 1s, limit_percentage: 85, spike_limit_percentage: 25 }
    batch: { send_batch_size: 2048, send_batch_max_size: 4096, timeout: 5s }
  service:
    pipelines:
      traces:
        receivers: [otlp]
        processors: [memory_limiter, batch]
        exporters: [loadbalancing/traces]
```

</details>

#### ゲートウェイ（Deployment） {#gateway-deployment}

このパイプラインは [OTelBin][gateway-otelbin] でも確認できます。

<details>
<summary>ゲートウェイコレクターの設定（簡略化）</summary>

```yaml
mode: deployment
config:
  receivers:
    otlp:
      protocols:
        grpc: { endpoint: 0.0.0.0:4317 }
        http: { endpoint: 0.0.0.0:4318 }
  connectors:
    forward/traces: {} # 単一入力、バックエンドごとのパイプラインにファンアウト
    spanmetrics: # サンプリング前にすべてのスパンから RED メトリクスを算出
      histogram:
        explicit:
          { buckets: [5ms, 10ms, 50ms, 100ms, 250ms, 500ms, 1s, 2s, 5s, 10s] }
        unit: s
      dimensions:
        - { name: http.request.method, default: GET }
        - name: http.response.status_code
        - name: http.route
        - name: server.address
      exemplars: { enabled: true }
      metrics_flush_interval: 60s
      metrics_expiration: 15m
  processors:
    memory_limiter:
      { check_interval: 5s, limit_percentage: 80, spike_limit_percentage: 25 }
    resource/drop:
      { attributes: [{ key: service.instance.id, action: delete }] }
    attributes/drop:
      actions:
        - { key: messaging.kafka.message.offset, action: delete }
        - { key: thread.id, action: delete }
    tail_sampling/inhouse:
      decision_wait: 15s
      num_traces: 200000
      policies:
        - {
            name: errors,
            type: status_code,
            status_code: { status_codes: [ERROR] },
          }
        - {
            name: baseline,
            type: probabilistic,
            probabilistic: { sampling_percentage: 5 },
          }
    tail_sampling/trace-backend:
      decision_wait: 15s
      num_traces: 200000
      policies:
        - name: hot-path-10pct # 最もボリュームの多いモバイルパスのサービス
          type: and
          and:
            and_sub_policy:
              - {
                  name: hot-path,
                  type: string_attribute,
                  string_attribute:
                    {
                      key: service.name,
                      values: ['mobile-.*'],
                      enabled_regex_matching: true,
                    },
                }
              - {
                  name: ten-pct,
                  type: probabilistic,
                  probabilistic: { sampling_percentage: 10 },
                }
        - name: hot-path-errors
          type: and
          and:
            and_sub_policy:
              - {
                  name: hot-path,
                  type: string_attribute,
                  string_attribute:
                    {
                      key: service.name,
                      values: ['mobile-.*'],
                      enabled_regex_matching: true,
                    },
                }
              - {
                  name: errors,
                  type: status_code,
                  status_code: { status_codes: [ERROR] },
                }
        - name: everything-else # その他すべてのサービス、全量保持
          type: string_attribute
          string_attribute:
            {
              key: service.name,
              values: ['mobile-.*'],
              enabled_regex_matching: true,
              invert_match: true,
            }
    batch: { send_batch_size: 8192, send_batch_max_size: 16384, timeout: 10s }
  exporters:
    otlp/inhouse:
      endpoint: dns:///inhouse-ingest-headless.example.internal:4317
      balancer_name: round_robin # 取り込み Pod 間のクライアントサイド gRPC バランシング
      tls: { insecure: true }
    otlp/trace-backend:
      endpoint: trace-backend.example.internal:4317
      sending_queue: { enabled: true, num_consumers: 10, queue_size: 500000 }
      tls: { insecure: true }
    otlphttp/metrics-backend:
      metrics_endpoint: https://metrics-backend.example.internal/v1/metrics
  service:
    pipelines:
      traces/in:
        receivers: [otlp]
        processors: [memory_limiter]
        exporters: [forward/traces]
      traces/inhouse:
        receivers: [forward/traces]
        processors:
          [tail_sampling/inhouse, resource/drop, attributes/drop, batch]
        exporters: [otlp/inhouse]
      traces/trace-backend:
        receivers: [forward/traces]
        processors:
          [tail_sampling/trace-backend, resource/drop, attributes/drop, batch]
        exporters: [otlp/trace-backend]
      traces/spanmetrics:
        receivers: [forward/traces]
        exporters: [spanmetrics]
      metrics/spanmetrics:
        receivers: [spanmetrics]
        processors: [memory_limiter, resource/drop, batch]
        exporters: [otlphttp/metrics-backend]
      metrics:
        receivers: [otlp]
        processors: [memory_limiter, resource/drop, batch]
        exporters: [otlphttp/metrics-backend]
```

</details>

## 教訓と課題 {#lessons-and-pain-points}

- **スパンメトリクスはサンプリング前に算出する。** トレースがバックエンドごとにサンプリングされると、サンプリング後に導出された RED メトリクスは不正確になります。
  `forward` コネクターの背後でサンプリングされていないストリームに対して `spanmetrics` を実行することで、ダッシュボードとアラートの正確性を維持しました。
- **1つのサンプリングポリシーですべてのバックエンドに対応することはできない。** `forward` コネクターとバックエンドごとの1つのパイプラインにより、各ストアが必要な割合を保持できるようになりました。
  トレースバックエンドには完全なトレースを、それ以外にはエラーと小さなベースラインを保持しています。
- **テイルサンプリングにはトレース対応のロードバランシングが必要。** 1つのトレースのスパンは多数のサービス、ノード、クラスターから発生します。
  トレース ID によるルーティングがなければ、異なるゲートウェイ Pod に着地し、各 Pod がフラグメントに対して判定を下すことになります。
- **サンプリングはエンジニアから見える状態でなければならない。** トレースが保持されなかった場合を知る必要があります。
  トレース ID でキー付けされたログとエラーテーブルがそのギャップを埋めています。
- **セマンティック規約の移行はダッシュボードに影響する。** `http.server.duration` から `http.server.request.duration` への移行により、既存のビューが参照するメトリクス名が変わりました。
  チームは移行期間中に両方を処理しました。

- **共有トレースがインシデント対応の通話を変える。** BFF、その背後のマイクロサービス、ベンダー製品が1つのトレースに表示されると、議論は「誰が担当するコンポーネントが遅いか」からトレースが示す内容へと移ります。

## 他の組織へのアドバイス {#advice-for-others}

Akbank の経験に基づいて、いくつかの教訓が際立っています。

- ゼロコード計装から始め、ビジネスフローが見えない箇所（バッチジョブ、メッセージコンシューマー）にのみ手動スパンを追加する。
- 自分たちが所有していないコードには Operator を使用する。
  ベンダー製品、.NET、その他の言語のアプリケーションが、コード変更なしで銀行自身の Java BFF サービスと同じトレースに参加できました。
- アプリケーションとバックエンドの間にゲートウェイを置き、すべての処理やエクスポートの変更がアプリケーションのデプロイメントではなくコレクターの設定で行われるようにする。
- リソース属性は早期に合意する。
  `service.name` の規約と `deployment.environment.name` は、どのダッシュボードよりも多くの時間を節約しました。
- ノイズ（ヘルスチェック、スクレイプエンドポイント）とシークレットを含む属性は、ネットワーク、メモリ、ストレージのコストがかかる前にノードエージェントでドロップする。
- `k8sattributes` で Pod ラベルからチームオーナーシップをすべてのスパンに付与する。
  これにより、チームにコード変更を依頼することなくチームごとのビューが可能になります。
- トレーシングバックエンドだけでなく、エンジニアが確認するすべての場所（ログやエラーテーブル）にトレースコンテキストを伝搬する。

## 今後の展望 {#whats-next}

- **モバイルオブザーバビリティ**：ほとんどの顧客はモバイルアプリを通じて銀行にアクセスします。
  アプリでのタップと、それが引き起こすバックエンドのトレースを1つのエンドツーエンドビューにすることが目標です。
- **プロファイリング**：チームは OpenTelemetry のプロファイリングシグナルの採用を計画しています。
  CPU とメモリのプロファイルがトレースと同じリソース属性を持ち、遅いスパンからプロファイルを開けるようにすることが目的です。
- **アップストリームへの貢献**：チームはプロジェクトへの貢献を開始しています。
  [Collector Helm チャートのテンプレート修正][helm-pr]と [Elasticsearch エクスポーターの sum temporality サポート][es-pr]は、いずれも KubeCon NA 2026 ContribFest での成果です。
  ギャップが見つかり次第、修正をアップストリームに送り続ける計画です。

[helm-pr]: https://github.com/open-telemetry/opentelemetry-helm-charts/pull/2551
[es-pr]: https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/52989
[lb-exporter]: https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter
[tailsample-processor]: https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor
[spanmetrics-connector]: https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/spanmetricsconnector
[agent-otelbin]: https://www.otelbin.io/#config=receivers%3A*N__otlp%3A*N____protocols%3A*N______grpc%3A_%7B_endpoint%3A_0.0.0.0%3A4317_%7D*N______http%3A_%7B_endpoint%3A_0.0.0.0%3A4318_%7D*Nprocessors%3A*N__memory*_limiter%3A*N____%7B_check*_interval%3A_5s%2C_limit*_percentage%3A_80%2C_spike*_limit*_percentage%3A_25_%7D*N__filter/noise%3A_*H_drop_health_/_scrape_noise_at_the_node*N____error*_mode%3A_ignore*N____traces%3A*N______span%3A*N________-_IsMatch*Cattributes%5B%22http.route%22%5D%2C_%22.***Chealth%7Cactuator%7Cmetrics*D.**%22*D*N________-_IsMatch*Cattributes%5B%22url.path%22%5D%2C*N__________%22.***Cactuator%7Cmetrics%7Cprometheus%7Cswagger%7Cfavicon*D.**%22*D*N__resource/delete%3A_*H_command_lines_can_carry_secrets*N____attributes%3A*N______-_%7B_key%3A_process.command*_line%2C_action%3A_delete_%7D*N______-_%7B_key%3A_process.command*_args%2C_action%3A_delete_%7D*N__attributes/kafka*_key%3A_*H_business_codes_from_the_Kafka_message_key*N____actions%3A*N______-_key%3A_messaging.kafka.message.key*N________pattern%3A_%5E*C%3FP%3Cfunction*_code%3E%5B%5E%7C%5D%2B*D*N________action%3A_extract*N__k8sattributes%3A*N____extract%3A*N______metadata%3A*N________%5B*N__________k8s.pod.name%2C*N__________k8s.node.name%2C*N__________k8s.namespace.name%2C*N__________k8s.deployment.name%2C*N__________container.image.name%2C*N__________container.image.tag%2C*N________%5D*N______labels%3A_*H_team_ownership_on_every_span*N________-_%7B_tag*_name%3A_dev-team%2C_key%3A_dev-team%2C_from%3A_pod_%7D*N________-_%7B_tag*_name%3A_sre-team%2C_key%3A_sre-team%2C_from%3A_pod_%7D*N__batch%3A_%7B_send*_batch*_size%3A_4096%2C_send*_batch*_max*_size%3A_32768%2C_timeout%3A_5s_%7D*Nexporters%3A*N__otlphttp/lb%3A_*H_traces_-%3E_load-balancing_tier*N____endpoint%3A_*S%7Benv%3ALB*_COLLECTOR*_ENDPOINT%7D*N____sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_10%2C_queue*_size%3A_500000_%7D*N__otlphttp/gateway%3A_*H_metrics_-%3E_gateway_directly*N____endpoint%3A_*S%7Benv%3AGATEWAY*_COLLECTOR*_ENDPOINT%7D*N____sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_10%2C_queue*_size%3A_500000_%7D*Nservice%3A*N__pipelines%3A*N____traces%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A*N________%5B*N__________memory*_limiter%2C*N__________filter/noise%2C*N__________resource/delete%2C*N__________attributes/kafka*_key%2C*N__________k8sattributes%2C*N__________batch%2C*N________%5D*N______exporters%3A_%5Botlphttp/lb%5D*N____metrics%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%2C_resource/delete%2C_batch%5D*N______exporters%3A_%5Botlphttp/gateway%5D
[lb-otelbin]: https://www.otelbin.io/#config=receivers%3A*N__otlp%3A*N____protocols%3A*N______grpc%3A_%7B_endpoint%3A_0.0.0.0%3A4317_%7D*N______http%3A_%7B_endpoint%3A_0.0.0.0%3A4318_%7D*Nexporters%3A*N__loadbalancing/traces%3A*N____routing*_key%3A_traceID_*H_all_spans_of_a_trace_-%3E_same_gateway_pod*N____protocol%3A*N______otlp%3A*N________tls%3A_%7B_insecure%3A_true_%7D*N________timeout%3A_15s*N________sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_20%2C_queue*_size%3A_3000_%7D*N________retry*_on*_failure%3A*N__________%7B*N____________enabled%3A_true%2C*N____________initial*_interval%3A_5s%2C*N____________max*_interval%3A_30s%2C*N____________max*_elapsed*_time%3A_60s%2C*N__________%7D*N____resolver%3A*N______k8s%3A*N________service%3A_otel-gateway-collector-headless*N________ports%3A_%5B4317%5D*Nprocessors%3A*N__memory*_limiter%3A*N____%7B_check*_interval%3A_1s%2C_limit*_percentage%3A_85%2C_spike*_limit*_percentage%3A_25_%7D*N__batch%3A_%7B_send*_batch*_size%3A_2048%2C_send*_batch*_max*_size%3A_4096%2C_timeout%3A_5s_%7D*Nservice%3A*N__pipelines%3A*N____traces%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%2C_batch%5D*N______exporters%3A_%5Bloadbalancing/traces%5D
[gateway-otelbin]: https://www.otelbin.io/#config=receivers%3A*N__otlp%3A*N____protocols%3A*N______grpc%3A_%7B_endpoint%3A_0.0.0.0%3A4317_%7D*N______http%3A_%7B_endpoint%3A_0.0.0.0%3A4318_%7D*Nconnectors%3A*N__forward/traces%3A_%7B%7D_*H_one_input%2C_fan-out_to_per-backend_pipelines*N__spanmetrics%3A_*H_RED_metrics_from_every_span%2C_before_sampling*N____histogram%3A*N______explicit%3A*N________%7B_buckets%3A_%5B5ms%2C_10ms%2C_50ms%2C_100ms%2C_250ms%2C_500ms%2C_1s%2C_2s%2C_5s%2C_10s%5D_%7D*N______unit%3A_s*N____dimensions%3A*N______-_%7B_name%3A_http.request.method%2C_default%3A_GET_%7D*N______-_name%3A_http.response.status*_code*N______-_name%3A_http.route*N______-_name%3A_server.address*N____exemplars%3A_%7B_enabled%3A_true_%7D*N____metrics*_flush*_interval%3A_60s*N____metrics*_expiration%3A_15m*Nprocessors%3A*N__memory*_limiter%3A*N____%7B_check*_interval%3A_5s%2C_limit*_percentage%3A_80%2C_spike*_limit*_percentage%3A_25_%7D*N__resource/drop%3A*N____%7B_attributes%3A_%5B%7B_key%3A_service.instance.id%2C_action%3A_delete_%7D%5D_%7D*N__attributes/drop%3A*N____actions%3A*N______-_%7B_key%3A_messaging.kafka.message.offset%2C_action%3A_delete_%7D*N______-_%7B_key%3A_thread.id%2C_action%3A_delete_%7D*N__tail*_sampling/inhouse%3A*N____decision*_wait%3A_15s*N____num*_traces%3A_200000*N____policies%3A*N______-_%7B*N__________name%3A_errors%2C*N__________type%3A_status*_code%2C*N__________status*_code%3A_%7B_status*_codes%3A_%5BERROR%5D_%7D%2C*N________%7D*N______-_%7B*N__________name%3A_baseline%2C*N__________type%3A_probabilistic%2C*N__________probabilistic%3A_%7B_sampling*_percentage%3A_5_%7D%2C*N________%7D*N__tail*_sampling/trace-backend%3A*N____decision*_wait%3A_15s*N____num*_traces%3A_200000*N____policies%3A*N______-_name%3A_hot-path-10pct_*H_highest-volume_mobile-path_services*N________type%3A_and*N________and%3A*N__________and*_sub*_policy%3A*N____________-_%7B*N________________name%3A_hot-path%2C*N________________type%3A_string*_attribute%2C*N________________string*_attribute%3A*N__________________%7B*N____________________key%3A_service.name%2C*N____________________values%3A_%5B%27mobile-.**%27%5D%2C*N____________________enabled*_regex*_matching%3A_true%2C*N__________________%7D%2C*N______________%7D*N____________-_%7B*N________________name%3A_ten-pct%2C*N________________type%3A_probabilistic%2C*N________________probabilistic%3A_%7B_sampling*_percentage%3A_10_%7D%2C*N______________%7D*N______-_name%3A_hot-path-errors*N________type%3A_and*N________and%3A*N__________and*_sub*_policy%3A*N____________-_%7B*N________________name%3A_hot-path%2C*N________________type%3A_string*_attribute%2C*N________________string*_attribute%3A*N__________________%7B*N____________________key%3A_service.name%2C*N____________________values%3A_%5B%27mobile-.**%27%5D%2C*N____________________enabled*_regex*_matching%3A_true%2C*N__________________%7D%2C*N______________%7D*N____________-_%7B*N________________name%3A_errors%2C*N________________type%3A_status*_code%2C*N________________status*_code%3A_%7B_status*_codes%3A_%5BERROR%5D_%7D%2C*N______________%7D*N______-_name%3A_everything-else_*H_all_other_services%2C_kept_in_full*N________type%3A_string*_attribute*N________string*_attribute%3A*N__________%7B*N____________key%3A_service.name%2C*N____________values%3A_%5B%27mobile-.**%27%5D%2C*N____________enabled*_regex*_matching%3A_true%2C*N____________invert*_match%3A_true%2C*N__________%7D*N__batch%3A_%7B_send*_batch*_size%3A_8192%2C_send*_batch*_max*_size%3A_16384%2C_timeout%3A_10s_%7D*Nexporters%3A*N__otlp/inhouse%3A*N____endpoint%3A_dns%3A///inhouse-ingest-headless.example.internal%3A4317*N____balancer*_name%3A_round*_robin_*H_client-side_gRPC_balancing_across_ingest_pods*N____tls%3A_%7B_insecure%3A_true_%7D*N__otlp/trace-backend%3A*N____endpoint%3A_trace-backend.example.internal%3A4317*N____sending*_queue%3A_%7B_enabled%3A_true%2C_num*_consumers%3A_10%2C_queue*_size%3A_500000_%7D*N____tls%3A_%7B_insecure%3A_true_%7D*N__otlphttp/metrics-backend%3A*N____metrics*_endpoint%3A_https%3A//metrics-backend.example.internal/v1/metrics*Nservice%3A*N__pipelines%3A*N____traces/in%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%5D*N______exporters%3A_%5Bforward/traces%5D*N____traces/inhouse%3A*N______receivers%3A_%5Bforward/traces%5D*N______processors%3A*N________%5Btail*_sampling/inhouse%2C_resource/drop%2C_attributes/drop%2C_batch%5D*N______exporters%3A_%5Botlp/inhouse%5D*N____traces/trace-backend%3A*N______receivers%3A_%5Bforward/traces%5D*N______processors%3A*N________%5Btail*_sampling/trace-backend%2C_resource/drop%2C_attributes/drop%2C_batch%5D*N______exporters%3A_%5Botlp/trace-backend%5D*N____traces/spanmetrics%3A*N______receivers%3A_%5Bforward/traces%5D*N______exporters%3A_%5Bspanmetrics%5D*N____metrics/spanmetrics%3A*N______receivers%3A_%5Bspanmetrics%5D*N______processors%3A_%5Bmemory*_limiter%2C_resource/drop%2C_batch%5D*N______exporters%3A_%5Botlphttp/metrics-backend%5D*N____metrics%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A_%5Bmemory*_limiter%2C_resource/drop%2C_batch%5D*N______exporters%3A_%5Botlphttp/metrics-backend%5D
