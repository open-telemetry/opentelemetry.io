---
title: Transform プロセッサーが v1 に到達
linkTitle: Transform プロセッサー v1
date: 2026-12-15
author: '[Tyler Helmuth](https://github.com/TylerHelmuth) (Grafana Labs)'
issue: https://github.com/open-telemetry/opentelemetry.io/issues/12935
sig: Collector SIG
default_lang_commit: 7bb729bfb7f1171aff59e8d4f707af1ceb7e491f
cSpell:ignore: Braydon Helmuth Kains LEEF nrdot spanlink xtransformprocessor
---

[Transform プロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor)が v1 になりました。
opentelemetry-collector-contrib v1.6.0 以降、Transform プロセッサーはトレース、メトリクス、ログに対して安定版となりました。

v1 のリリースは、Transform プロセッサーがテスト、ベンチマーク、ドキュメント、テレメトリーに関するコレクターの[「安定版」安定性基準](https://github.com/open-telemetry/opentelemetry-collector/blob/ebfdf90d82abe991c69554b31f2efc4a96622803/docs/component-stability.md#stable)を満たしていることを意味します。
また、1.x 全体にわたる互換性の約束も伴います。
Transform プロセッサーを使用している場合、プロセッサーの設定と動作が後方互換性を維持するという保証があります。
Transform プロセッサーの上にコンポーネントを構築する場合、Go API も互換性を維持します。

## v1 の保証がカバーする範囲 {#what-the-v1-guarantee-covers}

プロセッサーを昇格させる前に、[すべての設定フィールドをレビューしました](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51251)。
設定全体が 1.x の間は凍結されました。
これには実験的機能を有効にするオプションも含まれます。
トップレベルの `error_mode`、`flatten`、および `trace_statements`、`metric_statements`、`log_statements`、`profile_statements` リストがカバーされています。
また、[高度な設定](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#advanced-config)スタイルのすべてのフィールドもカバーされています。
`context`、`conditions`、`statements`、`shared_cache`、およびグループごとの `error_mode` です。
マイナーリリースで新しいオプションを追加できますが、既存のオプションの削除や名前変更、動作の変更は行いません。

ステートメントの記述方法は両方とも v1 の一部です。
フラットなリストを記述し、プロセッサーにパスから [OTTL コンテキストを推論](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#context-inference)させることができます。

```yaml
transform:
  log_statements:
    - set(log.attributes["environment"], "production")
```

あるいは、明示的な `context` の下にステートメントをグループ化することもできます。

```yaml
transform:
  log_statements:
    - context: log
      statements:
        - set(attributes["environment"], "production")
```

両方を意図的にサポートしています。
1.x を使い続けるために、動作している設定を新しいスタイルに書き直す必要はありません。
ただし、`context.path` スタイルを強く推奨します。
これは将来の v2 でも維持されるスタイルです。

プロセッサーには、OTTL の標準セットに加えて独自の関数もあります。
これらは Transform プロセッサー内でのみ意味を持つ関数で、あるメトリクスタイプを別のタイプに変換するような処理が含まれます。
メトリクス関数として `extract_sum_metric`、`convert_sum_to_gauge`、`merge_histogram_buckets`、ログパース関数として `ParseCEF`、`ParseCLF`、`ParseELF`、`ParseLEEF`、スパン用の `set_semconv_span_name` が含まれます。
これらはすべて[凍結](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#function-stability)されています。
1.x の間は、これらの削除やシグネチャまたは動作の後方互換性のない変更は行いません。
OTTL 自体の構文と標準関数は [OTTL v1 の保証](/blog/2026/ottl-v1/)でカバーされています。

関数の凍結は、新しい関数の追加にはるかに慎重にならなければならないことを意味します。
そのため、新しいプロセッサー関数は新しい OTTL 関数と同じプロセスに従います。
新しい関数は実験的な関数として導入され、それらを使用するステートメントは [`processor.transform.enableExperimentalFunctions`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#processortransformenableexperimentalfunctions) フィーチャーゲートを有効にした場合にのみパースされます。
実験的な関数はどのリリースでも変更または削除される可能性があります。
昇格には、少なくとも2回のマイナーリリースにわたって実験的な段階にあることと、完全なテストとドキュメントが必要です。
また、ユーザーからの実際の需要があり、その関数に対する未決の変更提案がなく、コードオーナーの承認を得ていることも必要です。
現在は実験的なプロセッサー関数がないため、このフィーチャーゲートを有効にしても新たに使える関数はありません。

Go API の保証は、カスタム Transform プロセッサーを構築する場合に重要です。
`NewFactoryWithOptions` と `With*Functions` オプションを使用すると、独自の OTTL 関数を持つ Transform プロセッサーを作成でき、`Default*Functions` ヘルパーはプロセッサーに同梱されている関数を返します。
これらを使用するコードは、すべての 1.x リリースに対してコンパイルが通り続けます。

保証の対象外の項目は以下のとおりです。

- プロファイルのサポートは開発中です。
  設定内の `profile_statements` オプションは凍結されていますが、プロファイルシグナルとその背後にある `profile` コンテキストは [`processor.transform.enableProfiles`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#processortransformenableprofiles) フィーチャーゲートによって制御されており、デフォルトで有効です。
- [`flatten.log`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#transformflattenlogs) 設定オプションは凍結されていますが、フラット化にはまだアルファの `transform.flatten.logs` フィーチャーゲートが必要です。
- `WithProfileFunctions`、`WithResourceFunctions`、`WithScopeFunctions` などの実験的な Go API は [`xtransformprocessor` モジュール](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/xtransformprocessor)にあり、0.x で個別にバージョン管理されています。
- OTTLの実験的な関数（[ラムダを活用した関数](/blog/2026/lambda-powered-function-land-in-ottl/)を含む）はOTTLのルールに従い、引き続きOTTLのフィーチャーゲートが必要です。

## アップグレード時の変更点 {#what-changes-when-you-upgrade}

v1 に至るまでのリリースで、1.x の間ずっと維持したくないものを整理しました。
ほとんどのユーザーが気づく変更は、デフォルトの `error_mode` が `propagate` ではなく `ignore` になったことです。
`propagate` では、1つのステートメントが失敗するとペイロード全体（有効なデータを含む）がドロップされていました。
`propagate` に依存している場合は、明示的に設定してください。
また、`flatten_data` オプションを `flatten.log` に置き換え、すでに安定版に達していた `processor.transform.defaultErrorModeIgnore` と `processor.transform.ConvertBetweenSumAndGaugeMetricContext` のフィーチャーゲートを削除しました。
これらのゲートをまだコレクターに渡している場合は、アップグレード前に削除してください。

複数のリリースを一度にアップグレードする場合は、お使いのバージョンと v1.6.0 の間の `processor/transform` に関する [contrib の変更ログ](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/CHANGELOG.md)エントリを確認してください。

## プロセッサーの監視 {#watching-the-processor}

ステートメントが機能しているかどうかはどうすればわかるでしょうか。
Transform プロセッサーは独自のメトリクスを発行しません。
かわりに、[コレクターがすべてのプロセッサーに対して生成するテレメトリー](/docs/collector/internal-telemetry/)に依存しています。
`otelcol_processor_incoming_items`、`otelcol_processor_outgoing_items`、`otelcol_processor_internal_duration` です。
デフォルトの `ignore` エラーモードでは、プロセッサーは失敗した各ステートメントまたは条件を `warn` レベルでログに出力します。
`propagate` を使用している場合、パイプラインにフィードするレシーバーの `otelcol_receiver_refused_*` メトリクスが、プロセッサーがエラーを返したタイミングを示します。

ステートメントが期待どおりに動作しない場合は、コレクターのログレベルを `debug` に設定してください。
OTTL は各ステートメントグループに対して推論したコンテキスト、すべてのステートメントの前後のデータ、各条件の結果をログに出力します。
大量の出力になりますが、OTTL がデータをどのように解釈しているかを正確に確認できます。
[トラブルシューティングガイド](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/67129c049a4dd07ad76349a669b5a85783ad3b2e/processor/transformprocessor/README.md#troubleshooting)に例があります。

## ここまでの道のり {#how-we-got-here}

Transformプロセッサーは2022年1月に[「クエリ言語を使ったTransformプロセッサー」](https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/7047)として始まりました。
そのクエリ言語はOTTLとなり、OTTLが最初に使われたのがTransformプロセッサーでした。
プロセッサーは v0.126.0 でベータに達し、現在は `otelcol`、`otelcol-contrib`、`otelcol-k8s` ディストリビューションに同梱されています。
[2026年の Collector 調査](/blog/2026/otel-collector-follow-up-survey-analysis/)では、2025年と比較して使用率が増加しました。

プロセッサーの安定化は、Collector SIG の[「デフォルトで安定版」](/blog/2025/stability-proposal-announcement/)の取り組みと、[最も使用されている Collector コンポーネントの安定化](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/44130)に向けた広範な取り組みの一部です。
2026年4月に[安定性トラッキングイシュー](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/47306)をオープンし、[テスト](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51243)、[ドキュメント](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51252)、[オブザーバビリティ](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51253)、[設定](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/51251)のレビューを進めました。
Transform プロセッサーの v1 は [OTTL の v1 到達](/blog/2026/ottl-v1/)にも依存していました。

[安定版への昇格申請](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/53322)は [Braydon Kains](https://github.com/braydonk)（Google）によってレビューされ、New RelicとGoogleから本番環境での使用実績に基づく推薦を得ました。
New Relicはプロセッサーを `nrdot-collector` ディストリビューションに同梱しており、数百の顧客アカウントでこのディストリビューションが本番環境で使用されています。
属性をプラットフォームの制限に合わせて切り詰めたり、Kubernetes で Prometheus 属性を OpenTelemetry セマンティック規約に正規化したり、コンテナランタイム、クラウド ID、クラスター ID などの詳細を抽出するために使用しています。
GoogleはGoogle-Built OpenTelemetry Collectorの公開ドキュメントでプロセッサーを推奨しており、Ops Agentは内部でOTTLを使用しているため、外部顧客と内部チームの両方が大規模に利用しています。
これらの推薦を得た上で、[#53387](https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/53387) でトレース、メトリクス、ログを安定版に昇格させました。

## 今後の展望 {#what-comes-next}

Transform プロセッサーが v1 に到達し、次は filter プロセッサーです。
現在、[安定版への昇格に取り組んでいます](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/47307)。

v1 は Transform プロセッサーが完成したという意味ではありません。
まだ追加したいことがたくさんあります。

- プロファイルのサポート。プロファイルシグナルが安定した後に安定版になります。
- リソースエンティティ参照のサポート（[#41092](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/41092)）。
  `xtransformprocessor` から開始されます。
- `flatten` のトレースとメトリクスへの拡張（[#32080](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/32080)）。
- 新しい `spanlink` OTTL コンテキストによるスパンリンクの変換の実験的サポート（[#52621](https://github.com/open-telemetry/opentelemetry-collector-contrib/pull/52621)）。
- 失敗したステートメントと条件をカウントするメトリクス。
  `error_mode: ignore` での失敗がログに依存せずに可視化されます（[#52158](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/52158)）。
- プロセッサー自体の実行に対するトレース（[#33433](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/33433)）。

協力したい場合は、新しい実験的な関数がリリースされたら試してみて、ユースケースに合わない場合はイシューをオープンしてください。
実験的な期間は、関数の引数や動作が間違っていることを伝える時期です。
昇格されると凍結されるからです。
また、質問に回答したり、プルリクエストをレビューしたり、[`processor/transform`](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues?q=is%3Aopen+is%3Aissue+label%3Aprocessor%2Ftransform) ラベルの付いたイシューに取り組むこともできます。
そして、今日プロセッサーでは処理できない変換がある場合は、ぜひお知らせください。

Transform プロセッサーを初めて使う場合は、[テレメトリーの変換](/docs/collector/transforming-telemetry/)から始めて、CNCF Slack の `#otel-collector` チャンネルでお会いしましょう。
