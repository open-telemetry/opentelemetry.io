---
title: テレメトリーの変換
weight: 26
default_lang_commit: 2eebc42c71161f8ab41fe34b38f5d98ac0d7df43
cSpell:ignore: k8sattributes LEEF ottl resourcedetection
---

ベンダーや他のシステムにデータを送信する前に、OpenTelemetry コレクターで手軽にデータを変換できます。
チームは、データのクリーンアップ、ガバナンスルールの順守、コスト削減、機密情報の除去などの目的でコレクターを利用しています。

[Collector Contrib リポジトリ](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor)で提供されているプロセッサーは、メトリクス、スパン、ログデータに対する数十種類の変換をサポートしています。
ほとんどの変換では、テレメトリーの変更に変換プロセッサー、ドロップにフィルタープロセッサーを使用します。
どちらも [OpenTelemetry Transformation Language](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/pkg/ottl)（OTTL）を使用します。
入門用の基本的な例は次のとおりです。

プロセッサーの構成はコレクターのパフォーマンスに影響します。
変換プロセッサーとフィルタープロセッサーでは、ステートメントや条件の数と複雑さ、およびテレメトリーの量に応じて CPU とメモリの使用量が増加します。

## 変換プロセッサーと OTTL {#the-transform-processor-and-ottl}

**プロセッサー**:
[変換プロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

変換プロセッサーは、パイプラインを通過するトレース、メトリクス、ログを変更します。
各シグナルに対して OTTL ステートメントのリストを指定します。
各ステートメントは関数を実行し、必要に応じて条件に一致する場合のみ実行できるため、1 つのプロセッサーで対象を絞った多数の変更を行えます。
変換プロセッサーでは、次のような処理が可能です。

- 属性の追加、更新、名前変更、削除のほか、スパン名やステータス、ログレコードの本文といった他のフィールドを変更する。
- JSON、キーと値のペア、XML、CSV、および CEF、LEEF、Common Log Format などのログ形式を文字列から解析して属性に取り込む。
- 機密値をハッシュ化するか、パターンに一致する部分を置換して秘匿する。
- Sum を Gauge に変換する、ヒストグラムからカウントや合計を抽出する、値をスケーリングする、データポイントを集約するなど、メトリクスの変換や再構成を行う。
- 大文字・小文字の変換、長い値の切り詰め、セマンティック規約に沿ったスパン名の設定によってデータを正規化する。

`error_mode` 設定は、ステートメントが失敗したときの動作を制御します。
デフォルトの `ignore` はエラーをログに記録して処理を続行するため、1 つの不正なステートメントによってデータがドロップされることはありません。

次の構成では、ログレコードに本文がない場合にログ属性をログレコードの本文へコピーします。

```yaml
processors:
  transform:
    error_mode: ignore
    log_statements:
      - set(log.body, log.attributes["message"]) where log.body == nil
```

## 基本的なフィルタリング {#basic-filtering}

**プロセッサー**:
[フィルタープロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor)

フィルタープロセッサーは、指定した OTTL 条件のいずれかに一致するテレメトリーをドロップします。

たとえば、サービス `app1`、`app2`、`app3` からのスパンデータ _のみ_ を許可し、他のすべてのサービスからのデータをドロップするには次のようにします。

```yaml
processors:
  filter/ottl:
    error_mode: ignore
    trace_conditions:
      - |
        resource.attributes["service.name"] != "app1" and
        resource.attributes["service.name"] != "app2" and
        resource.attributes["service.name"] != "app3"
```

`service1` というサービスからのスパンのみをドロップし、他のすべてのスパンを保持するには次のようにします。

```yaml
processors:
  filter/ottl:
    error_mode: ignore
    trace_conditions:
      - resource.attributes["service.name"] == "service1"
```

[フィルタープロセッサーのドキュメント](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor)には、ログやメトリクスのフィルタリングを含むさらに多くの例があります。

## 属性の追加または削除 {#adding-or-deleting-attributes}

**プロセッサー**:
[変換プロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

属性を追加または更新するには `set` 関数、削除するには `delete_key` 関数を使用します。
たとえば、次の構成はすべてのスパンに `account_id` という属性を追加し、機密性の高いヘッダー属性を削除します。

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(span.attributes["account_id"], 2245)
      - delete_key(span.attributes, "http.request.header.authorization")
```

`set` は既存の値を上書きします。
属性が存在しない場合のみ追加するには、`where span.attributes["account_id"] == nil` のような条件を付けます。

同じ関数は、サービス、ホスト、クラスターなど、テレメトリーを生成したエンティティを表す[リソース属性](/docs/specs/semconv/resource/)でも機能します。
たとえば、次の構成は Kubernetes クラスター名がまだ設定されていない場合に、別のリソース属性から設定します。

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(resource.attributes["k8s.cluster.name"], resource.attributes["k8s-cluster"]) where resource.attributes["k8s.cluster.name"] == nil and resource.attributes["k8s-cluster"] != nil
```

<!-- prettier-ignore-end -->

同じ変更をメトリクスやログにも適用するには、`metric_statements` と `log_statements` の下にもそのステートメントを追加します。

## メトリクスまたはメトリクス属性の名前変更 {#renaming-metrics-or-metric-attributes}

**プロセッサー**:
[変換プロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

メトリクスの名前を変更するには、`metric.name` を設定します。

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    metric_statements:
      - set(metric.name, "system.cpu.usage_time") where metric.name == "system.cpu.usage"
```

<!-- prettier-ignore-end -->

属性の名前を変更するには、値を新しいキーにコピーして古いキーを削除します。
次の例では、すべてのメトリクスのデータポイントで `cluster_name` を `cluster-name` に変更します。

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    metric_statements:
      - set(datapoint.attributes["cluster-name"], datapoint.attributes["cluster_name"]) where datapoint.attributes["cluster_name"] != nil
      - delete_key(datapoint.attributes, "cluster_name")
```

<!-- prettier-ignore-end -->

正規表現を使って多数のメトリクスや属性を一度に名前変更するには、`metric.name` に対して `replace_pattern` を使用するか、`datapoint.attributes` に対して `"key"` モードで `replace_all_patterns` を使用します。

## スパンステータスの設定 {#setting-a-span-status}

**プロセッサー**:
[変換プロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

変換プロセッサーを使用してスパンのステータスを設定します。
次の例では、`http.response.status_code` 属性が 400 の場合にスパンステータスを `Ok` に設定します。

<!-- prettier-ignore-start -->

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(span.status.code, STATUS_CODE_OK) where span.attributes["http.response.status_code"] == 400
```

<!-- prettier-ignore-end -->

`set(span.name, ...)` や [`set_semconv_span_name`](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor#set_semconv_span_name) を使って属性からスパン名を設定したり、[`ExtractPatterns`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/ottlfuncs/README.md#extractpatterns) と `merge_maps` を使ってスパン名から属性を抽出したりすることもできます。
その他の例については、[変換プロセッサーの例](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor#examples)を参照してください。

## リソース属性によるテレメトリーの強化 {#enriching-telemetry-with-resource-attributes}

**プロセッサー**:
[リソース検出プロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/resourcedetectionprocessor)および [k8sattributes プロセッサー](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor)

これらのプロセッサーはテレメトリーにインフラストラクチャのメタデータを追加するため、問題の原因がサービス自体ではなくホスト、クラウド、クラスターにあるのかを判別できるようになります。

リソース検出プロセッサーは、クラウドプロバイダー、リージョン、ホスト名といったクラウドやホストの情報を追加します。

```yaml
processors:
  resourcedetection/system:
    # クラウド環境に合わせて検出器のリストを変更します
    detectors: [env, system, gcp, ec2, azure]
    timeout: 2s
    override: false
```

k8sattributes プロセッサーは、Pod 名、ノード名、ワークロード名などの Kubernetes メタデータを追加します。
コレクターの Pod は、[特定の Kubernetes RBAC API への読み取りアクセス](https://pkg.go.dev/github.com/open-telemetry/opentelemetry-collector-contrib/processor/k8sattributesprocessor#readme-role-based-access-control)を持つように構成する必要があります。
デフォルトのオプションを使用するには、空のブロックで構成します。

```yaml
processors:
  k8sattributes/default:
```

## 詳細情報 {#learn-more}

- [OTTL 入門](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/pkg/ottl#getting-started)および[言語リファレンス](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/LANGUAGE.md)では、パス、条件、構文について説明しています。
- [OTTL 関数リファレンス](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/ottlfuncs/README.md)には、OTTL を使用するほとんどのコンポーネントで利用できる標準関数がまとめられています。
- [変換プロセッサーの README](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor) では、構成方法、プロセッサー独自の関数、例、トラブルシューティングを扱っています。
