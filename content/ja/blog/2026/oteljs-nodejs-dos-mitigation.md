---
title: Node.js の DoS 緩和策に関する OpenTelemetry JS の声明
linkTitle: OTel JS DoS 緩和策
date: 2026-01-15
author: >
  [Jamie Danielson](https://github.com/JamieDanielson) (Honeycomb)
sig: OpenTelemetry JS
default_lang_commit: e09d8dead6534196aa4f8bf774c27b22648a2e54
cSpell:ignore: Danielson
---

最近の Node.js セキュリティアドバイザリや、`async_hooks` に関連するサービス拒否（DoS）の潜在的な問題についての関連報道をご覧になったかもしれません。
OpenTelemetry（およびその他の APM ツール）は、コンテキスト伝搬に `AsyncLocalStorage` を使用しているため、言及されました。

明確にしておきたいのは、**これは OpenTelemetry のバグや脆弱性ではない**ということです。
この問題は、根本的には、可用性を保つためにスタック領域が枯渇したときの仕様で定められていない動作に依存するアプリケーションやフレームワークに起因します。
Node.js 24.x より前のバージョンでは、`AsyncLocalStorage` は `async_hooks` の上に実装されており、この安全でない前提と組み合わさることで、このエッジケースが再現しやすくなっていました。

Node.js チームは **Node.js 20.20.0 以降**でこの動作を修正し、このエッジケースを再現しにくくしました。
この修正は **Node.js 18 にはバックポートされない**ため、まだアップグレードしていない場合は Node.js 20 以上へのアップグレードが推奨される緩和策です。
影響を受けるバージョンとパッチの詳細については、[この表](https://nodejs.org/en/blog/vulnerability/january-2026-dos-mitigation-async-hooks#affected-versions)を参照してください。

OpenTelemetry 固有の変更は必要ありません。
Node.js のアップグレードガイダンスに従うだけで十分です。
いつものことですが、サポートされているパッチ適用済みの Node.js バージョンで実行することを推奨します。

修正を行った Node.js セキュリティチーム、そして正確な情報の共有に協力してくれたコミュニティに感謝します。
この件は周知のためにセキュリティリリースに含められましたが、V8 によってセキュリティの問題としては分類されていません。

詳細については、[Node.js セキュリティ速報](https://nodejs.org/en/blog/vulnerability/january-2026-dos-mitigation-async-hooks)を参照してください。
