---
title: OpenTelemetry セキュリティ監査の公開
linkTitle: セキュリティ監査の結果
date: 2024-07-22
author: '[Austin Parker](https://github.com/austinlparker)'
issue:
sig: GC
default_lang_commit: e09d8dead6534196aa4f8bf774c27b22648a2e54
---

世界中の何千もの組織と何百万ものユーザーが、オブザーバビリティツールキットの一部として [OpenTelemetry](/) を利用しています。
そのため、プロジェクトとして私たちのコードが安全で、セキュアで、高性能であることを保証するのは私たちの責任です。
[OSTIF](https://ostif.org/) および [7ASecurity](https://7asecurity.com/) と連携し、[Cloud Native Computing Foundation](https://www.cncf.io/) の支援のもと、OpenTelemetry コレクターと4つの SDK（Go、Java、C#、Python）のセキュリティ監査を最近実施しました。

この監査の公開と、その結果を発表できることを嬉しく思います。
OpenTelemetry コレクターにおいて1件の CVE が特定され、この監査の公開に先立って修正されました（詳細は [CVE-2024-36129](https://nvd.nist.gov/vuln/detail/CVE-2024-36129) を参照）。
また、5件の堅牢化に関する推奨事項が提示されました。
全体として、監査の結果は非常に良好であり、監査者はソースコードの品質の高さと、プロジェクトが遵守しているセキュリティのベストプラクティスを高く評価しました。

この監査の完了は、CNCF における次の成熟段階である卒業に向けた重要なマイルストーンとなります。
今後数か月のうちに、この件についてさらに共有する予定です。
OpenTelemetry ガバナンス委員会とセキュリティ SIG は、長年にわたる質の高い取り組みに対して、OpenTelemetry のコントリビューターとメンテナーを個人的に称えたいと思います。

最後に、以下の個人とグループに感謝の意を表します。

- SIG Security
- SIG Collector
- 7ASecurity
- OSTIF

監査の詳細については、[OSTIF](https://www.ostif.org/otel-audit-complete/) および 7A Security のブログで読むことができます。
また、[完全なレポート](https://7asecurity.com/reports/pentest-report-opentelemetry.pdf)もご覧いただけます。
