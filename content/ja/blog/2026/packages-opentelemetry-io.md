---
title: 署名済み OpenTelemetry Linux パッケージが packages.opentelemetry.io で公開
linkTitle: packages.opentelemetry.io で署名済み Linux パッケージを公開
date: 2026-12-08 # TODO: set to the publication date before merging
author: >-
  [Michele Mancioppi](https://github.com/mmanciop) (Dash0), [Denys
  Sedchenko](https://github.com/x1unix) (Grafana Labs)
issue: 13056
sig: Packaging SIG
announcement:
  ? OpenTelemetry system packages for Linux now ship from signed APT and DNF
    repositories at packages.opentelemetry.io. One command auto-instruments all
    the Java, .NET, Node.js, and Python services on a Linux host
  : https://opentelemetry.io/docs/platforms/linux/installation/
default_lang_commit: 183b94bdc77ff12a9da51b7aeb58eac2492d555c
cSpell:ignore: AlmaLinux debian gpgcheck Mancioppi Sedchenko
---

7月に、Linux ホスト向けの最初の OpenTelemetry システムパッケージを[発表しました](/blog/2026/packaging-first-repo/)。
パッケージを1つインストールし、Java、.NET、Node.js、または Python のアプリケーションを再起動すれば、自動的に計装されます。
その発表には2つの注意事項がありました。
リポジトリは GitHub Pages でホストされており、本番ワークロードには適していませんでした。
また、パッケージは署名されておらず、インストール手順では APT と DNF の署名チェックをスキップするよう指示していました。

両方の注意事項が解消されました。
パッケージはホスト型ビルドサービスでビルドおよび署名され、プロジェクトが管理するドメイン `packages.opentelemetry.io` から配信されます。

## パッケージの配信方法 {#how-the-packages-reach-you}

パッケージは openSUSE の [Open Build Service](https://build.opensuse.org/project/show/home:opentelemetry:stable)（OBS）の `home:opentelemetry:stable` プロジェクトでビルドおよび署名されます。
OBS が署名鍵を生成し、自身の署名サーバーに保管するため、秘密鍵がプロジェクトや CI で扱われることはありません。

各リリース後、GitHub Actions ワークフローが OBS の公開物の署名とチェックサムを検証し、変更を加えずに Cloudflare R2（`opentelemetry.cdn.cncf.io`）にコピーします。
`packages.opentelemetry.io` へのリクエストはそこにリダイレクトされます。
ディストリビューションファミリーごとにリポジトリが1つずつあります。

- `https://packages.opentelemetry.io/debian/`
- `https://packages.opentelemetry.io/ubuntu/`
- `https://packages.opentelemetry.io/rpm/`

パッケージマネージャーの参照先を OBS に直接向けるのではなく、プロジェクトのドメインに向けることで、ビルドサービスやストレージを後から変更しても、設定したリポジトリアドレスを変更する必要がありません。

これに伴い、さらに2つの変更がありました。
各パッケージは、すべてのパッケージを1つのリリースタグからまとめてリリースするのではなく、上流のエージェントがリリースされたときやパッケージの設定が変更されたときに個別にリリースされるようになりました。
また、リポジトリには以前にリリースされたバージョンもインストール可能な状態で保持されます。
詳細は[パブリッシング設計](https://github.com/open-telemetry/opentelemetry-packaging/blob/a7489809a121353b18bc7f966e91cb14dff29f7b/docs/design/package-publishing.md)を参照してください。

## 署名済みリポジトリ {#signed-repositories}

APT と DNF がリポジトリの署名を検証するようになりました。
最初の発表にあった `trusted=yes` と `gpgcheck=0` の行はインストール手順から削除されています。

Debian では、署名鍵とリポジトリを追加してからインストールします（Ubuntu では、両方の URL で `debian` を `ubuntu` に置き換えてください）。

```sh
sudo install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://packages.opentelemetry.io/debian/Release.key |
  sudo tee /etc/apt/keyrings/opentelemetry.asc > /dev/null
sudo tee /etc/apt/sources.list.d/opentelemetry.sources > /dev/null <<EOF
Types: deb
URIs: https://packages.opentelemetry.io/debian/
Suites: ./
Signed-By: /etc/apt/keyrings/opentelemetry.asc
EOF
sudo apt update
sudo apt install opentelemetry
```

Fedora、RHEL、およびその派生ディストリビューションでは、リポジトリファイルをダウンロードします。
このファイルにより、パッケージとリポジトリメタデータの両方の署名チェックが有効になります。

```sh
sudo curl -fsSL -o /etc/yum.repos.d/opentelemetry.repo \
  https://packages.opentelemetry.io/rpm/opentelemetry.repo
sudo dnf install opentelemetry
```

[インストールガイド](/docs/platforms/linux/installation/)には、各ディストリビューションでのインストール手順と、1つの言語向けの自動計装パッケージだけをインストールする方法が記載されています。

## サポート対象 {#whats-supported}

パッケージは Debian 12 以降、Ubuntu 22.04 以降、Fedora、および EL 9 以降の RHEL 互換ディストリビューション（RHEL、AlmaLinux、Rocky Linux など）をサポートしています。
`x86_64` と `aarch64` の両方が利用可能です。

`opentelemetry` メタパッケージはすべてをインストールします。
一部だけが必要な場合は、コンポーネントを個別にインストールしてください。

- `opentelemetry-injector`
- `opentelemetry-java-autoinstrumentation`
- `opentelemetry-nodejs-autoinstrumentation`
- `opentelemetry-dotnet-autoinstrumentation`
- `opentelemetry-python-autoinstrumentation`

言語パッケージはインジェクターを推奨パッケージとして提案するだけで、依存はしません。
言語パッケージを単独でインストールした場合、エージェントはディスク上に存在しますが、アプリケーションにロードされません。
`opentelemetry-injector` を併せてインストールしてください。

## GitHub Pages リポジトリからの移行 {#migrating-from-the-github-pages-repositories}

最初の発表で使用していた GitHub Pages リポジトリは廃止され（[opentelemetry-packaging#230](https://github.com/open-telemetry/opentelemetry-packaging/pull/230)）、すでに存在しません。

7月の手順に従っていた場合、移行に必要な追加手順は多くても1つです。
Debian と Ubuntu では、古いソースファイルを削除してから、上記の手順で新しいリポジトリを追加してください。

```sh
sudo rm /etc/apt/sources.list.d/opentelemetry.list
```

Fedora、RHEL、およびその派生ディストリビューションでは、新しいリポジトリファイルのパスは古いものと同じため、ダウンロードすると古い設定が上書きされます。
追加の手順は不要です。

## 既知の制限事項 {#known-limitations}

EL 9（RHEL 9、AlmaLinux 9、Rocky Linux 9）ではデフォルトの `python3` は Python 3.9 であり、Python 自動計装はこのバージョンをサポートしていません。
そこで Python アプリケーションを計装するには、AppStream の `python3.11` などの新しいインタープリターで実行してください。
より良い解決策を [opentelemetry-packaging#217](https://github.com/open-telemetry/opentelemetry-packaging/issues/217) で追跡しています。

OpenTelemetry コレクターはまだ `opentelemetry` メタパッケージに含まれていません。
デフォルトでは、自動計装は OTLP を `localhost` にエクスポートするため、テレメトリーを受信してバックエンドに転送するコレクターをホスト上で実行することを推奨します。
[Linux にコレクターをインストール](/docs/collector/install/binary/linux/)してから、SDK をコレクターまたはバックエンドに直接向ける方法について[設定](/docs/platforms/linux/configuration/)を参照してください。

## フィードバックをお寄せください {#tell-us-how-it-goes}

テストホストにパッケージをインストールし、うまくいったことといかなかったことを教えてください。
[opentelemetry-packaging](https://github.com/open-telemetry/opentelemetry-packaging/issues) リポジトリにイシューを作成するか、CNCF Slack の [#otel-packaging チャンネル](https://cloud-native.slack.com/archives/C0AD17NMBLZ)で連絡するか、[毎週木曜日 午前8時（太平洋時間）](https://github.com/open-telemetry/community/blob/4fd806eafaa0d379a98eedd45ce11e47c92921f4/sigs.md?from_branch=main#packaging)に開催される Packaging SIG ミーティングにご参加ください。
