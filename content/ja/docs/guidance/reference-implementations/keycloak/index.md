---
title: 'Keycloak: プロジェクトメンテナーの視点から見たネイティブ OpenTelemetry サポート'
linkTitle: Keycloak
default_lang_commit: bc23a211ace207525dad735c3087f47cc464c5c8
cSpell:ignore: Bartoš Fabrizia Keycloak Rossano Stożek Öjeling
---

[Marcin "Perk" Stożek](https://github.com/perk)（Elastic）、
[Martin Bartoš](https://github.com/mabartos)（IBM）、
[Juliano Costa](https://github.com/julianocosta89)（Dash0）、
[Johanna Öjeling](https://github.com/johannaojeling)（community）、
[Fabrizia Rossano](https://github.com/frossano-grafana)（Grafana Labs）、
[Alexander Schwartz](https://github.com/ahus1)（IBM）著 | 2026年11月2日

このリファレンス実装では、CNCF プロジェクトであり、コミュニティ主導で広く利用されているオープンソースのアイデンティティおよびアクセス管理（IAM）システムである [Keycloak](https://www.keycloak.org/) を取り上げます。
Keycloak は、OpenID Connect（OIDC）、OAuth 2.0、SAML などの業界標準プロトコルを通じて、人間と非人間の両方のユーザーを認証し、アプリケーションを保護します。
このページは、自分たちが提供するソフトウェアにネイティブの OpenTelemetry サポートを追加するプロジェクトメンテナーの視点で書かれています。
他のリファレンス実装が組織による OpenTelemetry のデプロイ方法を説明しているのに対し、こちらはメンテナー側の視点です。

Keycloakチームの [Martin Bartoš](https://github.com/mabartos) と [Alexander Schwartz](https://github.com/ahus1) は、システムを本番運用により適したものにしようとしたとき、必要な機能が最初からそろったオブザーバビリティ体験を思い描いていました。
[Quarkus](https://quarkus.io/) Java フレームワークをベースに、ミッションクリティカルな認証フローに対してユーザーが信頼できるネイティブテレメトリーを目標としていました。
しかし、OpenTelemetryのスムーズな統合を進めるなかで、メンテナーにとっては新しいシグナルの実装と同じくらい、アーキテクチャ上のトレードオフの検討が重要になることが多いとわかりました。

## ネイティブがエージェントに勝るとき：Java の世界からの教訓 {#when-native-beats-agents-lessons-from-the-java-world}

最初の明白な手段は [OpenTelemetry Java エージェント](/docs/zero-code/java/agent/)でした。
これは起動時にアタッチしてバイトコードをその場で書き換えることで、あらゆる JVM アプリにトレーシングを導入できるゼロコードの方法です。
チームはこれにより OpenTelemetry の機能をすばやく試すことができましたが、コストはすぐに顕在化しました。
Keycloak の場合、エージェントはほぼ瞬時だったはずの起動に数十秒を追加しました。
これは Keycloak に固有の問題ではありません。
エージェントはアプリケーションがロードするすべてのクラスをスキャンし、場合によっては変換する必要があり、エージェントのメンテナーは[この起動オーバーヘッドがアプローチに固有のものであることを確認しています](https://github.com/open-telemetry/opentelemetry-java-instrumentation/issues/8629)。
ユーザーからは、起動時間がおよそ3分の1増加するという報告が寄せられています。

> 「OpenTelemetry Java エージェントを使って機能を試すことはできましたが、Keycloak の起動が非常に遅くなりました」と Alexander Schwartz はインタビューで述べています。
> 「即座のパフォーマンスと迅速なスケーリングが重要なセキュリティに敏感なアプリケーションにおいて、起動時間に数十秒を追加することは、私たちがサポートしたいことではありませんでした。」

チームはネイティブの Quarkus 統合に移行し、必要なテレメトリーを維持しつつ高速な起動を実現しました。
同様にパフォーマンスが重視されるアプリケーションのメンテナーにとって、汎用エージェントよりもネイティブのフレームワークサポートを優先する価値があります。

## シグナルの統合：メトリクスとトレース {#integrating-the-signals-metrics-and-traces}

Keycloak のオブザーバビリティの旅はメトリクスから始まり、即座に価値をもたらしましたが、チームはまもなく、深い根本原因分析にはトレーシングが欠けているピースであることに気づきました。
データベースや LDAP のボトルネックが絡む複雑なフローでは、トレーシングがリクエストの停滞箇所を正確に特定するために必要なコンテキストを提供しました。
これらのシグナルを連携させる効果が最も明確に表れたのは、エグゼンプラーを使ったときです。
開発者はメトリクスのスパイクから代表的なトレースに直接ジャンプできるようになり、99パーセンタイルのレイテンシーのトラブルシューティングにかかる時間が劇的に短縮されました。

断片化されたアーキテクチャの課題について振り返り、Martin Bartoš は次のように述べています。

> 「ミートアップやカンファレンスで、断片化されたオブザーバビリティスタックのセットアップが非常にわかりにくいというコミュニティメンテナーの声をよく聞きます。
> Keycloak での私たちの目標は、ユーザーに切り離された Prometheus エンドポイント、別々のトレーシングエクステンション、独立したログアグリゲーターを個別に扱わせるのではなく、1つのネイティブパラダイムの下にこの体験を完全に統一することです。」

## Keycloak でのトレーシングの有効化 {#enabling-tracing-in-keycloak}

トレーシングは Keycloak 自体の設定で有効にします。
OpenTelemetry サポートはデフォルトで有効になっていますが、実際に使用するにはトレーシングなどの少なくとも1つのコンポーネントを有効にする必要があります。
以下の設定で、Keycloak はトレースのエクスポートを開始します。

```sh
bin/kc.sh start --tracing-enabled=true ...
```

または、Keycloak Operatorを使ってKubernetes上にKeycloakをデプロイする場合は以下のようにします。

```yaml
apiVersion: k8s.keycloak.org/v2alpha1
kind: Keycloak
metadata:
  name: example-kc
spec:
  telemetry:
    endpoint: http://localhost:4317 # デフォルトオプション
    serviceName: keycloak # デフォルトオプション
    protocol: grpc # デフォルトオプション
  tracing:
    enabled: true
```

これらの機能のセットアップに関する完全なガイドについては、Keycloak の公式ドキュメントの[テレメトリー](https://www.keycloak.org/observability/telemetry)と[トレーシング](https://www.keycloak.org/observability/tracing)を参照してください。

![HTTP リクエスト、認証フロー、データベースクエリのスパンを含む Keycloak トレースを表示する Jaeger UI](jaeger-tracing.png)

_画像出典：
[Keycloak トレーシングガイド](https://www.keycloak.org/observability/tracing)_

## 「信頼」のトレードオフ：プッシュモデルとプルモデル {#the-trust-trade-off-push-vs-pull-models}

OpenTelemetry への移行は、データの信頼に関する根本的な議論も浮き彫りにしました。
Prometheus のような従来のプルベースモデルは、スクレイパーが既知の信頼できるエンドポイントに接続するため、高い信頼性を提供します。
Alexander Schwartz はその懸念について次のように説明しています。

> 「従来からPrometheusを使ってきた私は、プルベースのシステムに備わっているバックプレッシャーと、信頼の基点があることを重視しています。
> アーキテクチャがオープンな TCP ソケット上のプッシュベースのテレメトリーに完全に依存する場合、プラットフォームオペレーターにとって複雑な境界の問題が生じます。
> そのメトリクスを報告したPodを本当に検証できるのか、あるいは侵害されたPodが不正なシグナルでインフラストラクチャを圧倒する可能性があるのではないか、という問題です。」

プッシュベースのシグナルにおける組み込みのバックプレッシャーの欠如は、メンテナーにとって中核的な懸念であり続けています。
メンテナーは、オブザーバビリティスタック自体が負債になりかねない過負荷からアプリケーション環境を保護しなければなりません。

## 教訓と課題 {#lessons-and-pain-points}

今後を見据えると、より多くの標準化とより良いツールへの明確な要望があります。
Keycloak にとって、アイデンティティプロバイダー向けの標準化された[セマンティック規約](/docs/specs/semconv/)が存在しないことは、カスタム接頭辞に頼ることを意味し、エコシステム全体の一貫性を期待するユーザーにとって摩擦を生んでいます。

Martin Bartoš は、非専門家にとって参入障壁が依然として高いことを強調しました。

> 「ほとんどの開発者は OpenTelemetry の専門家ではなく、ビジネスコンプライアンス要件を実装する新規参入者です。
> その道のりは急な学習曲線から始まります。
> だからこそ、エコシステムはデプロイ前に破壊的変更を防ぐための明確なベストプラクティスガイドと自動化された検証ツールを緊急に必要としています。」

チームはまた、OpenTelemetry を導入しようとするメンテナーは、[Weaver](https://github.com/open-telemetry/weaver) のようなより良い検証ツールと、新規参入者が統合プロセスをナビゲートするのに役立つ包括的なガイドから恩恵を受けるだろうと述べています。

## 他のプロジェクトへのアドバイス {#advice-for-others}

自分たちのプロジェクトにOpenTelemetryサポートを追加するメンテナーに対して、Keycloakチームがまず勧めるのは、エージェントの採用を決める前にそのコストを測定することです。
Keycloak は迅速に起動しスケールする必要があり、ネイティブのフレームワークサポートがより適した選択であることがわかりました。
チームはまた、最初に効果が出るシグナルから始めることを推奨しており、彼らにとってはそれはメトリクスでした。
次のステップは、すべてのシグナルを1つのネイティブ設定で公開し、ユーザーが断片化されたスタックを自分で組み立てる必要がないようにすることです。

テレメトリーをプッシュすることは、メンテナーがセキュリティを確保すべき範囲も変えます。
受信側がデータの送信元を検証する手段を必要とするからです。
そして、セマンティック規約がプロジェクトのドメインをまだカバーしていない場合は、属性名を慎重に選び、上流の規約が策定された時点でそちらに移行する計画を立てるよう、チームはアドバイスしています。
