---
title: OpenTelemetry の人々 - KubeCon Japan 2026
linkTitle: Humans of OTel Japan 2026
date: 2026-10-15
author: >-
  [Yoshi Yamaguchi](https://github.com/ymotongpoo) (Grafana Labs)
sig: End User SIG
default_lang_commit: 70612b2970f039954416fdbb7abe4ad5b29f1321
# prettier-ignore
cSpell:ignore: chikahisa fujikane kohei loglass mikata mixi ohira okamoto sugimoto yoshi yoshiki yuzuru
---

[Humans of OpenTelemetry](/blog/2025/humans-of-otel-eu/) の第5弾が戻ってきました。
今回は初めて日本からお届けします！
横浜で開催された KubeCon + CloudNativeCon Japan 2026 で、日本のクラウドネイティブコミュニティの OpenTelemetry エンドユーザーと実践者の皆さんにインタビューし、どのように OTel に関わるようになったのかを伺いました。

- [Yuzuru Ohira](https://github.com/yuzujoe) (LayerX)
- [Chikahisa Mikata](https://github.com/chmikata) (Loglass)
- [Yoshiki Fujikane](https://github.com/ffjlabo) (CyberAgent)
- [Takashi Okamoto](https://github.com/okamototk) (NTT DATA)
- [Kohei Sugimoto](https://github.com/kohbis) (MIXI)

インタビューは日本語で行われ、以下の書き起こしはその英訳です。
動画の録画が公開され次第、この記事に追加します。

これまでに OpenTelemetry に貢献してくださったすべての皆さんに感謝いたします。
2026年以降も引き続きのご貢献を楽しみにしています！ 🎉

## 書き起こし {#transcript}

皆さんの話をご紹介します。

### 1- OTel の人々との出会い {#1--meet-the-humans-of-otel}

**YUZURU OHIRA:** 大平譲です。LayerX でエンジニアリングマネージャーをしています。

**MIKATA CHIKAHISA:** 三方と申します。Loglass で SRE をしています。

**YOSHIKI FUJIKANE:** 藤金義貴と申します。プラットフォームエンジニアをしています。

**TAKASHI OKAMOTO:** NTT DATA の AI ストラテジスト、岡本隆です。

**KOHEI SUGIMOTO:** 杉本航平と申します。MIXI で SRE をしています。

### 2- OpenTelemetry にどう関わるようになりましたか？ {#2--how-did-you-get-involved-in-opentelemetry}

**YUZURU OHIRA:** 以前オブザーバビリティの会社に勤めていて、そこで OpenTelemetry に取り組んでいました。今の会社でも実際に OpenTelemetry を使いながら、関わり続けています。

**MIKATA CHIKAHISA:** Grafana スタックを導入するプロジェクトがあって、それが OpenTelemetry との最初の出会いでした。

**YOSHIKI FUJIKANE:** 社内で運用しているプラットフォームのオブザーバビリティを改善するために、Datadog のような SaaS ツールを使っています。今は特に OpenTelemetry コレクターを採用したい段階に来ていて、現在は評価フェーズです。その評価のために使い始めたことが、関わるきっかけになりました。

**TAKASHI OKAMOTO:** オブザーバビリティを始めた当初は、ベンダーごとにやり方がバラバラでしたが、OpenTelemetry で標準化されました。それがすごくいいなと思って、関わるようになりました。

**KOHEI SUGIMOTO:** オブザーバビリティの SaaS 製品を使っている中で、自分たちにもっと合うものを探していて、OpenTelemetry に出会いました。

### 3- オブザーバビリティの意味とは？ {#3--what-is-the-meaning-of-observability}

**YUZURU OHIRA:** 私にとっては、システムアーキテクチャの一部です。自分が書くコードのアーキテクチャの一部として設計するものだと思っています。

**MIKATA CHIKAHISA:** システムの健全な状態を示すために欠かせない情報だと思っています。

**YOSHIKI FUJIKANE:** オブザーバビリティは、システムを運用するうえで欠かせない鍵の1つです。大小さまざまなサービスを開発していくと、年月が経つにつれて、そのサービスに関する知識は薄れていきます。それでも、システムからシグナルを継続的に収集し、それを使ってシステムをブラックボックスとして理解できることに、運用の観点から価値があると感じています。その意味で、オブザーバビリティは本当に必要なものだと思います。

**TAKASHI OKAMOTO:** オブザーバビリティは、システムの中のすべて、悪い部分も良い部分も見せてくれるのぞき穴のようなものです。

**KOHEI SUGIMOTO:** 自分のシステムを正しく理解し、正しい方向に改善していくための手段だと思います。

### 4- あなたにとって OpenTelemetry とは？ {#4--what-is-opentelemetry-to-you}

**YUZURU OHIRA:** OpenTelemetry は、オブザーバビリティを設計するときの最も基本的な考え方です。私にとっては教科書のようなもので、自分の実装を作るときに OpenTelemetry の実装を参照しています。

**MIKATA CHIKAHISA:** システムの健全な状態を表現するための標準的なルールや仕様だと思っています。

**YOSHIKI FUJIKANE:** 私にとって OpenTelemetry とは何か。本当に難しい質問です。今の私にとっては、実験してみるのが面白いもの、ですね。

**TAKASHI OKAMOTO:** OpenTelemetry は、そののぞき穴にデータを送り込むものです。メトリクス、ログ、トレース、あらゆる種類のデータを運びます。つまりパイプです。「穴」と呼ぶのは失礼なので、パイプですね。

**KOHEI SUGIMOTO:** オブザーバビリティにはたくさんの難しさがありますが、OpenTelemetry はその中で指針を与えてくれるものだと思います。

### 5- 好きなテレメトリーシグナルは？ {#5--what-is-your-favorite-telemetry-signal}

**YUZURU OHIRA:** トレーシングが大好きです。

**MIKATA CHIKAHISA:** トレースです。トレースはすべての基盤で、最初にして最も重要な核の部分だと思っているので、本当に大好きです。

**YOSHIKI FUJIKANE:** 好きなシグナルはトレースです。個人的に、システムがどう動くのかを学ぶのが本当に好きなので、システムの中でどんな振る舞いが起きて、その結果何が起きたのかを教えてくれるシグナルが自分には一番合っています。だからトレースを選びました。

**TAKASHI OKAMOTO:** シグナルそのものというよりは、最近 AI エージェントのオブザーバビリティに取り組んでいるので、[Generative AI セマンティック規約](/docs/specs/semconv/gen-ai/) が好きです。

**KOHEI SUGIMOTO:** メトリクスです。たくさんの種類のテレメトリデータの中で、メトリクスは他のものをうまく吸収できて、コストの最適化や要約のようなことにも貢献できます。

## まとめ {#wrapping-up}

KubeCon + CloudNativeCon Japan からお届けする初めての Humans of OpenTelemetry でした。
オブザーバビリティベンダーでの勤務、Grafana スタックの導入、コレクターの評価、ベンダー間の共通標準への歓迎、SaaS ツールよりも合うものの探索と、5人それぞれ異なる道のりで OpenTelemetry にたどり着きました。
好きなシグナルは5人中3人がトレースで、メトリクスと Generative AI セマンティック規約も票を集めました。

物語を共有してくださった Yuzuru、Mikata、Yoshiki、Takashi、Kohei の皆さんに心から感謝いたします。
今後のイベントでも Humans of OpenTelemetry を日本に届けられることを願っています！

## 参加しましょう！ {#join-us}

あなたの組織で OpenTelemetry をどう活用しているか、ぜひお聞かせください！共有の方法はこちらです。

- [CNCF Community Slack](https://communityinviter.com/apps/cloud-native/cncf) の
  [#otel-sig-end-user チャンネル](https://cloud-native.slack.com/archives/C01RT3MSWGZ)
  に参加する
- [OTel in Practice](/community/end-user/otel-in-practice/) セッションに参加する
- [OpenTelemetry ブログ](/docs/contributing/blog/) であなたの物語を共有する
- あなたの経験をもとに
  [ブループリントやリファレンス実装](/docs/guidance/#how-to-contribute)
  を提案する
- その他、見てみたいセッションがあれば
  [CNCF Community Slack](https://communityinviter.com/apps/cloud-native/cncf)
  で私たちに連絡する

[Bluesky](https://bsky.app/profile/opentelemetry.io)、
[Mastodon](https://fosstodon.org/@opentelemetry)、
[LinkedIn](https://www.linkedin.com/company/opentelemetry/) で OpenTelemetry をフォローし、
**#OpenTelemetry** ハッシュタグを使ってあなたの物語を共有してください！

そして、素晴らしい OpenTelemetry コンテンツをお届けする
[YouTube チャンネル](https://youtube.com/@otel-official) の登録もお忘れなく！
