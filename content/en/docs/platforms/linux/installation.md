---
title: Installation
weight: 10
description:
  Add the OpenTelemetry package repository and install the system packages on
  Debian, Ubuntu, Fedora, or RHEL and derivatives.
# prettier-ignore
cSpell:ignore: AppStream keyrings metapackage showduplicates unhold versionlock
---

The OpenTelemetry system packages are built and signed on the
[Open Build Service](https://build.opensuse.org/project/show/home:opentelemetry:stable)
and served from `packages.opentelemetry.io`, with APT repositories for Debian
and Ubuntu and a YUM repository for RPM-based distributions. This page covers
adding the repository and installing the `opentelemetry` metapackage, which
pulls in the
[OpenTelemetry Injector](https://github.com/open-telemetry/opentelemetry-injector)
and the auto-instrumentation for Java, .NET, Node.js, and Python.

## Supported distributions

The packages support the following distributions, on `x86_64` and `aarch64`:

- Debian 12 and newer
- Ubuntu 22.04 and newer
- Fedora, and RHEL-compatible distributions from EL 9 onward, such as RHEL,
  AlmaLinux, and Rocky Linux

Both APT and DNF verify the repository signature, so there is no need to disable
signature checks.

## Debian {#debian}

Create the directory for third-party signing keys, if it does not exist yet:

```sh
sudo install -d -m 0755 /etc/apt/keyrings
```

Download the repository signing key:

```sh
curl -fsSL https://packages.opentelemetry.io/debian/Release.key |
  sudo tee /etc/apt/keyrings/opentelemetry.asc > /dev/null
```

Add the repository:

```sh
sudo tee /etc/apt/sources.list.d/opentelemetry.sources > /dev/null <<EOF
Types: deb
URIs: https://packages.opentelemetry.io/debian/
Suites: ./
Signed-By: /etc/apt/keyrings/opentelemetry.asc
EOF
```

Refresh the package index:

```sh
sudo apt update
```

Install the full auto-instrumentation suite:

```sh
sudo apt install opentelemetry
```

Alternatively, install the injector and a
[single language](#install-individual-languages):

<details>
<summary>Java</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-java-autoinstrumentation
```

</details>

<details>
<summary>Node.js</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-nodejs-autoinstrumentation
```

</details>

<details>
<summary>.NET</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-dotnet-autoinstrumentation
```

</details>

<details>
<summary>Python</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-python-autoinstrumentation
```

</details>

## Ubuntu {#ubuntu}

Create the directory for third-party signing keys, if it does not exist yet:

```sh
sudo install -d -m 0755 /etc/apt/keyrings
```

Download the repository signing key:

```sh
curl -fsSL https://packages.opentelemetry.io/ubuntu/Release.key |
  sudo tee /etc/apt/keyrings/opentelemetry.asc > /dev/null
```

Add the repository:

```sh
sudo tee /etc/apt/sources.list.d/opentelemetry.sources > /dev/null <<EOF
Types: deb
URIs: https://packages.opentelemetry.io/ubuntu/
Suites: ./
Signed-By: /etc/apt/keyrings/opentelemetry.asc
EOF
```

Refresh the package index:

```sh
sudo apt update
```

Install the full auto-instrumentation suite:

```sh
sudo apt install opentelemetry
```

Alternatively, install the injector and a
[single language](#install-individual-languages):

<details>
<summary>Java</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-java-autoinstrumentation
```

</details>

<details>
<summary>Node.js</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-nodejs-autoinstrumentation
```

</details>

<details>
<summary>.NET</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-dotnet-autoinstrumentation
```

</details>

<details>
<summary>Python</summary>

```sh
sudo apt install opentelemetry-injector opentelemetry-python-autoinstrumentation
```

</details>

## Fedora, RHEL, and derivatives {#yum}

Add the repository. The repository file enables signature checks for both the
packages and the repository metadata, and fetches the signing key from
`packages.opentelemetry.io`:

```sh
sudo curl -fsSL -o /etc/yum.repos.d/opentelemetry.repo \
  https://packages.opentelemetry.io/rpm/opentelemetry.repo
```

Install the full auto-instrumentation suite:

```sh
sudo dnf install opentelemetry
```

Alternatively, install the injector and a
[single language](#install-individual-languages):

<details>
<summary>Java</summary>

```sh
sudo dnf install opentelemetry-injector opentelemetry-java-autoinstrumentation
```

</details>

<details>
<summary>Node.js</summary>

```sh
sudo dnf install opentelemetry-injector opentelemetry-nodejs-autoinstrumentation
```

</details>

<details>
<summary>.NET</summary>

```sh
sudo dnf install opentelemetry-injector opentelemetry-dotnet-autoinstrumentation
```

</details>

<details>
<summary>Python</summary>

```sh
sudo dnf install opentelemetry-injector opentelemetry-python-autoinstrumentation
```

</details>

> [!NOTE]
>
> On EL 9 (RHEL 9, AlmaLinux 9, Rocky Linux 9), the default `python3` package is
> Python 3.9, which the Python auto-instrumentation does not support: it needs
> CPython 3.10 to 3.13. To instrument Python applications, run them on a newer
> interpreter from AppStream, such as `python3.11` or `python3.12`. See
> [opentelemetry-packaging#217](https://github.com/open-telemetry/opentelemetry-packaging/issues/217).

## Migrate from the GitHub Pages repositories

Earlier versions of this page installed the packages from repositories hosted on
GitHub Pages. Those repositories have been deleted and are no longer reachable.
If you added them, replace them with the repositories above.

On Debian and Ubuntu, remove the old source, then follow the [Debian](#debian)
or [Ubuntu](#ubuntu) steps:

```sh
sudo rm /etc/apt/sources.list.d/opentelemetry.list
```

On Fedora, RHEL, and derivatives, the [repository download](#yum) overwrites the
old `/etc/yum.repos.d/opentelemetry.repo` file, so no extra step is needed.

## Verify the installation

Restart an application written in a supported language, or start a new one, and
confirm that it emits telemetry to your configured destination. Until you
[configure a destination](../configuration/), telemetry is sent using OTLP to
`localhost` on ports `4317` (gRPC) and `4318` (HTTP), so you need a
[Collector](/docs/collector/) or another OTLP receiver listening there to see
the data.

## Install individual languages

The `opentelemetry` metapackage installs the injector together with the
auto-instrumentation for all supported languages. If you only need a subset,
install the injector and the packages for the languages you need, as shown in
the [Debian](#debian), [Ubuntu](#ubuntu), and [Fedora and RHEL](#yum) sections:

| Package                                    | Contents                                                    |
| ------------------------------------------ | ----------------------------------------------------------- |
| `opentelemetry-injector`                   | The injector, which loads the agents into every new process |
| `opentelemetry-java-autoinstrumentation`   | The [Java agent](/docs/zero-code/java/agent/)               |
| `opentelemetry-nodejs-autoinstrumentation` | The [Node.js auto-instrumentation](/docs/zero-code/js/)     |
| `opentelemetry-dotnet-autoinstrumentation` | The [.NET auto-instrumentation](/docs/zero-code/dotnet/)    |
| `opentelemetry-python-autoinstrumentation` | The [Python auto-instrumentation](/docs/zero-code/python/)  |

> [!NOTE]
>
> The language packages only suggest the injector. If you install a language
> package without `opentelemetry-injector`, the agent is on disk, but nothing
> loads it into your applications automatically.

## Install a specific version {#specific-version}

The commands above install the latest packages. To match a version you tested,
or to roll back a regression, install a specific version and keep it from being
upgraded. The examples use the Java agent; the commands are the same for every
package.

### Read a version

A package version has the form `<component version>-<package release>`, for
example `2.34.0-6.1`. The component version, `2.34.0`, is the version of the
upstream agent or injector that the package ships. The package release, `6.1`,
counts the packaging changes made at that component version, so a higher release
ships the same agent with newer packaging. When several releases of the same
component version are available, pick the highest one.

A release of a package normally has the same version string in the Debian,
Ubuntu, and RPM repositories. The repositories keep earlier versions, but the
project does not guarantee how long a version stays available. The RPM
repository started later than the Debian and Ubuntu ones, so it lists fewer
earlier versions.

### List available versions

<details>
<summary>Debian and Ubuntu</summary>

List every version in the repository:

```sh
apt list --all-versions opentelemetry-java-autoinstrumentation
```

To also see which version is installed and which one APT would install, use:

```sh
apt-cache policy opentelemetry-java-autoinstrumentation
```

</details>

<details>
<summary>Fedora, RHEL, and derivatives</summary>

List every version in the repository:

```sh
dnf list --showduplicates opentelemetry-java-autoinstrumentation
```

</details>

### Install a version

<details>
<summary>Debian and Ubuntu</summary>

Append `=` and the version to the package name:

```sh
sudo apt install opentelemetry-java-autoinstrumentation=2.34.0-6.1
```

To get the highest package release of a component version, use a pattern instead
of the full version:

```sh
sudo apt install 'opentelemetry-java-autoinstrumentation=2.34.0-*'
```

To go back to a version older than the installed one, add `--allow-downgrades`:

```sh
sudo apt install --allow-downgrades opentelemetry-java-autoinstrumentation=2.33.1-6.1
```

</details>

<details>
<summary>Fedora, RHEL, and derivatives</summary>

Append `-` and the version to the package name:

```sh
sudo dnf install opentelemetry-java-autoinstrumentation-2.34.0-6.1
```

With only the component version, such as
`opentelemetry-java-autoinstrumentation-2.34.0`, dnf installs its highest
package release. `dnf install` also downgrades when the requested version is
older than the installed one, and `dnf downgrade` does the same explicitly:

```sh
sudo dnf downgrade opentelemetry-java-autoinstrumentation-2.34.0-2.1
```

</details>

### Keep a version

An installed version is replaced by the latest one at the next `apt upgrade` or
`dnf upgrade`, unless you hold it.

<details>
<summary>Debian and Ubuntu</summary>

Hold the package:

```sh
sudo apt-mark hold opentelemetry-java-autoinstrumentation
```

APT then skips the package when upgrading. To change its version later, release
the hold first:

```sh
sudo apt-mark unhold opentelemetry-java-autoinstrumentation
```

Alternatively, an APT preferences pin keeps a component version while still
taking its newer package releases. Create
`/etc/apt/preferences.d/opentelemetry-java-autoinstrumentation`:

```sh
sudo tee /etc/apt/preferences.d/opentelemetry-java-autoinstrumentation > /dev/null <<EOF
Package: opentelemetry-java-autoinstrumentation
Pin: version 2.34.0-*
Pin-Priority: 1001
EOF
```

A priority above 1000 also lets APT move a newer installed version back to the
pinned one; pass `--allow-downgrades` to `apt upgrade` for that.

</details>

<details>
<summary>Fedora, RHEL, and derivatives</summary>

The `versionlock` command locks the installed version. It is built into dnf5 on
Fedora 41 and newer. On EL 9, install the plugin that provides it:

```sh
sudo dnf install 'dnf-command(versionlock)'
```

Lock the installed version:

```sh
sudo dnf versionlock add opentelemetry-java-autoinstrumentation
```

Release the lock:

```sh
sudo dnf versionlock delete opentelemetry-java-autoinstrumentation
```

</details>

### Specific versions and the metapackage

The `opentelemetry` metapackage depends on the other packages without versions.
Installing it adds the latest version of every package that is not installed
yet, and it does not hold anything. To use specific versions with the
metapackage, install and hold the individual packages: the metapackage accepts
the versions that are installed, and upgrades leave the held packages alone.

<details>
<summary>Debian and Ubuntu</summary>

Install the metapackage together with the specific versions:

```sh
sudo apt install opentelemetry opentelemetry-injector=0.11.0-5.1 opentelemetry-java-autoinstrumentation=2.33.1-6.1
```

Hold those versions:

```sh
sudo apt-mark hold opentelemetry-injector opentelemetry-java-autoinstrumentation
```

</details>

<details>
<summary>Fedora, RHEL, and derivatives</summary>

Install the specific versions:

```sh
sudo dnf install opentelemetry-injector-0.12.1-4.1 opentelemetry-java-autoinstrumentation-2.34.0-2.1
```

Lock them:

```sh
sudo dnf versionlock add opentelemetry-injector opentelemetry-java-autoinstrumentation
```

Install the metapackage, which adds the latest version of the remaining
packages:

```sh
sudo dnf install opentelemetry
```

</details>

## Next steps

- [Configuration](../configuration/): send telemetry to your Collector or
  backend.
