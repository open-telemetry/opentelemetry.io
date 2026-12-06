---
title: OpenChoreo における OpenTelemetry を活用した分散トレーシングと Kubernetes イベント
linkTitle: OpenChoreo のトレーシングと K8s イベント
date: 2026-12-04
author: >-
  [Nilushan Costa](https://github.com/nilushancosta) (WSO2), [Akila
  Induranga](https://github.com/akila-i) (WSO2)
canonical_url: https://www.cncf.io/blog/2026/10/27/opentelemetry-powered-distributed-tracing-and-kubernetes-events-in-openchoreo/
issue: https://github.com/open-telemetry/opentelemetry.io/issues/12137
sig: End-User SIG
default_lang_commit: 6a0597f164591750c0fb9bbc100f84054a3f1c47
# prettier-ignore
cSpell:ignore: Akila awsxray azuremonitor googlecloud Induranga k8sattributes k8seventenrich Nilushan openchoreo sattributes seventenrich youtube
---

開発者のエディターから本番環境にコードを届けるには、ビルド、テスト、デプロイ、そして実行後の振る舞いの理解が必要です。
Internal Developer Platform（IDP）は、これらすべてを通る「ゴールデンパス」を提供し、開発者がツールをつなぎ合わせる作業ではなくビジネスロジックに集中できるようにすることを約束します。
オブザーバビリティはそのパスにおける重要なステップの一つであり、ワークロードが何をしているかを理解するのに役立ちます。
しかし、選択肢となるオブザーバビリティツールは多すぎ、接続すべきコンポーネントも多すぎ、管理すべきダッシュボードも多すぎます。
そのため、オブザーバビリティはプラットフォームの課題となっています。

この記事では、OpenChoreo が OpenTelemetry を使ってこの課題にどう取り組んでいるかを紹介します。
OpenChoreo は [OpenTelemetry コレクター](/docs/collector/)を使用して、分散トレーシングと永続的でエンリッチされた Kubernetes イベントという2つのプラットフォーム機能を提供しています。

## OpenChoreo とは {#what-is-openchoreo}

[OpenChoreo](https://openchoreo.dev/) は [CNCF Sandbox プロジェクト](https://www.cncf.io/sandbox-projects/)であり、Kubernetes 向けのモジュラーなオープンソース Internal Developer Platform です。
アプリケーションのビルド、デプロイ、監視、セキュリティ保護がすぐに使える状態で動作し、拡大するモジュールのエコシステムによってプラットフォームチームは好みのツールに入れ替えることができます。

モジュールとは、プラガブルなインテグレーションのことで、通常は Helm チャートとしてパッケージされ、特定のツールで1つのプラットフォーム機能を提供します。
たとえば、API ゲートウェイ、CI ワークフローエンジン、オブザーバビリティバックエンドなどです。
利用可能なモジュールは [OpenChoreo エコシステム](https://openchoreo.dev/ecosystem/)に一覧があり、[モジュール概要](https://openchoreo.dev/docs/platform-engineer-guide/modules/overview/)でその仕組みが説明されています。

OpenChoreo はプラットフォームをプレーンに分割し、それぞれが Kubernetes 上で動作します。
コントロールプレーンがプラットフォームの状態を管理します。
1つ以上のデータプレーンがワークロードを実行します。
オプションのワークフロープレーンがビルドとテストのワークフローを実行し、オブザーバビリティプレーンがオブザーバビリティデータを収集して提供します。
これらの上に、エクスペリエンスプレーンがあり、[Backstage](https://backstage.io) ベースのポータル、CLI、IDE 統合、MCP サーバーを通じて、人間と AI エージェントの双方にアクセス手段を提供します。

```mermaid
flowchart LR
    exp["エクスペリエンスプレーン<br/>ポータル、CLI、<br/>AI エージェント"] <--> cp["コントロールプレーン"]
    cp --> dp["データプレーン<br/>ワークロード"]
    cp --> wp["ワークフロープレーン<br/>ビルドとテストの<br/>ワークフロー"]
    dp -->|"ランタイム<br/>テレメトリー"| modules
    wp -->|"ワークフロー<br/>テレメトリー"| modules
    observer -->|"テレメトリーの<br/>クエリ"| exp

    subgraph op["オブザーバビリティプレーン"]
        modules["ログ、メトリクス、トレース<br/>モジュール"] --> observer["Observer"]
    end
```

_図1: OpenChoreo のプレーン。
データプレーンとワークフロープレーンはオブザーバビリティプレーンのモジュールにテレメトリーを送信し、Observer はそれをエクスペリエンスプレーンに提供します。_

## プラットフォームの中核としてのオブザーバビリティ {#observability-as-a-core-pillar}

IDP は、プラットフォームやとくにワークロードで何が起きているかを確認できるようになって初めて完成します。
そのため、OpenChoreo はオブザーバビリティを後付けではなく最初から組み込んでいます。
オブザーバビリティプレーンは、プラットフォーム全体からログ、メトリクス、トレース、イベントを収集します。

そのプレーンの中心にあるのが Observer であり、[ヘキサゴナル](https://en.wikipedia.org/wiki/Hexagonal_architecture)（「ポートとアダプター」）アーキテクチャに従っています。
一方の側では、ログ、メトリクス、トレーシングの API（インバウンドポート）を公開し、ポータル、CLI、エージェントがクエリできるようにしています。
もう一方の側では、公開された仕様を持つアダプター API を通じてストレージバックエンドに接続します。
各バックエンドは、関連するアダプターを実装する[エコシステムモジュール](https://github.com/openchoreo/community-modules)として提供されるため、トレースを [Jaeger](https://www.jaegertracing.io/) や [OpenSearch](https://opensearch.org/) から AWS X-Ray に移行するには、プラットフォームを変更するのではなく、別の Helm チャートをインストールするだけで済みます。

```mermaid
flowchart TB
    portal["ポータル"] --> inbound
    cli["CLI"] --> inbound
    agents["AI エージェント"] --> inbound

    subgraph observer["Observer"]
        inbound["ログ、メトリクス、トレーシング API<br/>（インバウンドポート）"]
        core{{"Observer コア"}}
        outbound["アダプター API<br/>（アウトバウンドポート）"]
        inbound --> core --> outbound
    end

    outbound --> logs["ログモジュール<br/>OpenSearch、<br/>OpenObserve など"]
    outbound --> metrics["メトリクスモジュール<br/>Prometheus、<br/>CloudWatch など"]
    outbound --> traces["トレーシングモジュール<br/>OpenSearch、<br/>AWS X-Ray など"]
```

_図2: Observer のヘキサゴナルアーキテクチャ。
上部のインバウンドポートにコンシューマーがクエリし、下部のプラガブルなアダプターモジュールが選択されたバックエンドと通信します。_

この設計はまた、OpenChoreo がテレメトリーの収集方法を規定しないことも意味します。
各モジュールはその選択を独立して行うことができ、一方で Observer のアダプターはポータル、CLI、エージェントにとって同じエクスペリエンスを維持します。
たとえば、デフォルトのログモジュールは [Fluent Bit](https://fluentbit.io/) を使用しており、これは Kubernetes 上でコンテナログの転送に広く使われている軽量プロセッサーです。
デフォルトのメトリクスモジュールは [Prometheus](https://prometheus.io/) を基盤としており、多くのプラットフォームチームがすでにクラスターメトリクスのために運用しています。
一方、一部のクラウド固有のメトリクスモジュールはプロバイダーの規約に従っています。
たとえば、AWS CloudWatch メトリクスモジュールは OpenTelemetry コレクターを使用しています。
デフォルトのトレースモジュールには、OpenTelemetry コレクターが自然な選択肢です。
アプリケーションはすでに OpenTelemetry SDK と [OTLP](/docs/specs/otlp/) を通じてスパンを発行しているからです。
ログやメトリクスに OpenTelemetry を使いたいチームは、プラットフォームを変更することなく、コレクターベースのモジュールをかわりに使用できます。
OpenTelemetry コレクターは Kubernetes イベントもキャプチャでき、これら2つの OpenTelemetry を活用した機能がこの記事の焦点です。

## OpenTelemetry が担う役割 {#where-opentelemetry-fits}

OpenChoreo は2つの機能のために OpenTelemetry コレクターに依存しており、それぞれに異なるコレクターを実行しています。

- **分散トレーシング**は、OpenChoreo が設定したパイプラインを備えた上流の[コレクター Contrib ディストリビューション](/docs/collector/distributions/)を使用します。
- **Kubernetes イベント**は、[OpenTelemetry Collector Builder](/docs/collector/extend/ocb/)（OCB）でビルドされた専用のコレクターディストリビューションを使用します。
  これには、各イベントをその参照先オブジェクトに関するメタデータでエンリッチするカスタムプロセッサーが含まれています。

### 分散トレーシング {#distributed-tracing}

分散トレーシングがなければ、処理が枝分かれして数十のマイクロサービスにまたがるリクエストをデバッグするのは非常に困難です。
OpenChoreo はこれを効率化します。
開発者は言語に合った [OpenTelemetry SDK](/docs/languages/) または[ゼロコード計装](/docs/zero-code/)を追加し、標準の `OTEL_*` 環境変数をワークロードに設定して、スパンが OTLP 経由で OpenChoreo が実行するコレクターにエクスポートされるようにするだけです。
それ以降はプラットフォームが引き継ぎます。

- **受信**: `otlp` レシーバーがワークロードからスパンを取り込みます。
  コレクターは各データプレーンにローカルで実行されるため、スパンは発生元のクラスターから出る前に処理されます。
- **エンリッチ**:
  [`k8sattributes`](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/c64840337cf400792cb684037ed998428b268197/processor/k8sattributesprocessor) プロセッサーが各スパンをそれを生成した Pod にマッチングし、その Pod の Kubernetes メタデータを付与します。
  OpenChoreo はデプロイするすべてのワークロードにラベルを付けるため、それらのラベルによって各スパンが OpenChoreo の概念（所属するプロジェクト、コンポーネント、環境）にマッピングされます。
- **サンプリング**:
  [`tail_sampling`](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/c64840337cf400792cb684037ed998428b268197/processor/tailsamplingprocessor) プロセッサーは、スパンを確認した後にどのトレースを保持するかを決定するため、最初のスパンからの推測ではなくトレース全体を考慮して判断できます。
- **エクスポート**: エンリッチされたトレースは、オブザーバビリティプレーンの中央コレクターに転送されるか、`googlecloud`、`awsxray`、`azuremonitor` エクスポーターを使ってクラウドバックエンドに直接送信されます。
  `otlphttp` エクスポーターは OTLP ネイティブのバックエンドをカバーし、認証エクステンションが各エクスポーターの認証情報を提供します。

このパイプラインはトレーシングモジュールとして提供されます。
OpenChoreo のエコシステムモジュールとして Helm でインストールされ、1つのバックエンド向けのコレクター設定と対応する Observer アダプターがバンドルされています。
トレーシングモジュールは現在、OpenSearch、OpenObserve、AWS X-Ray、Azure Application Insights、Google Cloud Trace 向けが利用可能です。

トレースは OpenChoreo ポータルの Traces タブに表示され、コンポーネント、環境、時間範囲でフィルタリングできるため、開発者はポータルから離れることなくデバッグできます。
[Observability Plane MCP サーバー](https://openchoreo.dev/docs/reference/mcp-servers/#observability-plane-mcp-server)は同じトレーシングデータをツールを通じて公開しているため、AI エージェントも分散トレースを使ってアプリケーションをデバッグできます。

![図3: OpenChoreo ポータルでのトレース。失敗している10秒の RecommendationService スパンがリクエストの他の部分から目立っています。](portal-trace.png)

_図3: OpenChoreo ポータルでのトレース。
失敗している10秒の RecommendationService スパンがリクエストの他の部分と比べて目立っています。_

### 永続的な Kubernetes イベント {#persistent-kubernetes-events}

すべてのインシデントがアプリケーションログやトレースに現れるわけではありません。
ブラックフライデーにリソース制限に達してデプロイメントがスケールできない場合、その証拠は Kubernetes イベントにあります。
プラットフォームエンジニアは `kubectl get events` を使いますが、デフォルトでは API サーバーはイベントを約1時間しか保持しません。
誰かがインシデントを調査する頃には、それを説明するイベントはすでに消えていることがよくあります。

イベントはまた、トレースに使用されるエンリッチメントの手法にも対応しにくい性質があります。
イベントは Pod、Deployment、ReplicaSet、Job など多くの種類のオブジェクトについて発行されるため、スパンのように Pod の関連付けを通じてワークロードに紐づけることができません。
OpenChoreo はこのギャップを埋めるために[専用のコレクターディストリビューション](https://github.com/openchoreo/community-modules/tree/35fac05461e3287ed0ddecc8911d292135a4dd35/observability-events-otel-collector)を含んでいます。

- **収集**: コレクター Contrib リポジトリの [`k8s_events`](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/c64840337cf400792cb684037ed998428b268197/receiver/k8seventsreceiver) レシーバーがクラスター全体のイベントを監視し、各イベントを OpenTelemetry のログレコードに変換します。
  イベントメッセージがログ本文になり、イベントタイプ（`Normal` または `Warning`）が重大度を設定し、イベントのフィールドが属性になります。
  コレクターは単一レプリカとして動作するため、各イベントは一度だけ記録されます。
- **エンリッチ**: カスタムプロセッサーの `k8seventenrich` が、各イベントが参照するオブジェクトを検索し、そのラベル、アノテーション、制御元のオーナーリファレンスをリソース属性としてイベントにコピーします。
  `k8s.object.label.<key>`、`k8s.object.annotation.<key>`、`k8s.object.owner.{kind,name,uid}` が追加されます。
  検索はクラスター全体のインメモリインフォーマーキャッシュから行われるため、エンリッチメントによるイベントパス上の API サーバー呼び出しの追加はありません。
- **エクスポート**: `batch` プロセッサーの後、イベントは耐久性のあるログバックエンドに送信されます。
  このディストリビューションには OpenSearch、OTLP（gRPC および HTTP）、AWS CloudWatch Logs、debug エクスポーターがバンドルされており、OpenSearch や OpenObserve などのバックエンドをカバーしています。

```mermaid
flowchart TB
    k8s["Kubernetes API サーバー"] -->|"イベント"| collector

    subgraph collector["イベントコレクター（単一レプリカの OpenTelemetry コレクター）"]
        direction LR
        receiver["k8s_events<br/>レシーバー"]
        enrich["k8seventenrich<br/>プロセッサー"]
        cache[("インフォーマー<br/>キャッシュ")]
        batch["batch<br/>プロセッサー"]
        exporter["エクスポーター"]
        receiver -->|"ログ<br/>レコード"| enrich
        cache -.->|"ラベル、<br/>オーナー"| enrich
        enrich --> batch --> exporter
    end

    collector --> backend["ログバックエンド: OpenSearch、OpenObserve、CloudWatch Logs など"]
```

_図4: イベントパイプライン。
`k8seventenrich` プロセッサーがインメモリインフォーマーキャッシュから各イベントをエンリッチしてから、バッチ処理およびエクスポートされます。_

エンリッチされたラベルが OpenChoreo 自身の識別子を持つため、ポータルは各コンポーネントのイベントを Events タブに表示でき、プロジェクト、コンポーネント、環境の情報を含めて、API サーバーがイベントを破棄した後も長期間にわたって確認できます。
これにより、イベントは短命なものではなく、永続的なオブザーバビリティの層になります。

![図5: OpenChoreo ポータルでのコンポーネントの Kubernetes イベント。各イベントに OpenChoreo のメタデータが付与されています。](portal-events.png)

_図5: OpenChoreo ポータルでのコンポーネントの Kubernetes イベント。
各イベントに OpenChoreo のメタデータが付与されています。_

このディストリビューションはエコシステムモジュールとして公開されており、Helm でオブザーバビリティプレーンにインストールします。

```sh
helm upgrade --install observability-events-otel-collector \
  oci://ghcr.io/openchoreo/helm-charts/observability-events-otel-collector \
  --namespace openchoreo-observability-plane --create-namespace \
  --version 0.2.0
```

初期状態では debug エクスポーターを通じてエンリッチされたイベントを出力します。
モジュールの README に OpenSearch、OpenObserve、CloudWatch Logs への接続方法が記載されています。

## なぜ OpenTelemetry なのか {#why-opentelemetry}

4つの強みにより、OpenTelemetry は OpenChoreo のオブザーバビリティプレーンにとって適切な選択肢となりました。

- **デフォルトでベンダーニュートラル**: ベンダー固有のエージェントではプラットフォームが1つのバックエンドに縛られてしまいます。
  OTLP はオープンスタンダードであり、コレクターはベンダーニュートラルであり、どちらも幅広いベンダーにサポートされています。
- **ほとんどの用途に対応するコンポーネント**: コレクターのレシーバー、プロセッサー、エクスポーターのカタログが、OpenChoreo が組み立てる必要のあるもののほとんどをカバーしているため、各パイプラインの大部分はコードではなく設定です。
- **多数の言語向け SDK**: 開発者はすでに使っている言語で計装でき、プラットフォームはどの言語かを気にする必要がありません。
- **拡張可能なコア**: イベントのエンリッチメントのように既存のコンポーネントが適合しない場合でも、カスタムプロセッサーは小さくテスト可能な Go のコードで済み、OCB が上流のコンポーネントとともにディストリビューションにビルドします。
  OpenChoreo チームはこれを OpenTelemetry コミュニティに還元することを計画しています。

## 試してみる {#try-it-yourself}

[GCP マイクロサービスデモサンプル](https://github.com/openchoreo/openchoreo/tree/4bd2b139ff9cf23d3b7e33a3d37ad7718b7c437e/samples/gcp-microservices-demo)は、Google のマイクロサービスデモを OpenChoreo 上にデプロイします。
起動後、単一のリクエストをサービス間で追跡して遅延や障害の発生箇所を見つけ、次にデプロイメントアクションの背後にあるイベントを読んで、クラスターが実際に何を行ったかを確認できます。

## まとめ {#wrapping-up}

OpenChoreo は、コレクターのレシーバー、プロセッサー、エクスポーターがプラットフォームチームにとって何を可能にするかを示しています。
標準コンポーネントが取り込み、エンリッチメント、サンプリング、エクスポートを処理し、小さなカスタムプロセッサーがそれらではカバーできない1つのギャップを埋めます。
エンリッチされたトレースと永続化された Kubernetes イベントを開発者ポータルに取り込むことで、OpenChoreo は Kubernetes の運用負担を開発者からさらに取り除き、ソフトウェアの開発に集中できるようにします。

詳細やプロジェクトへの参加については、[openchoreo.dev](https://openchoreo.dev/) にアクセスするか、[Slack](https://openchoreo.dev/slack) でコミュニティに参加するか、[GitHub](https://github.com/openchoreo/openchoreo) でプロジェクトを探索してください。

OpenChoreo と OpenTelemetry の実際の動作を確認するには、OTel in Practice セッションをご覧ください。

<div class="td-max-width-on-larger-screens">
{{< youtube yyJmBj8k7mk >}}
</div>
