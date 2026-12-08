---
title: Installation
weight: 10
description:
  Add the OpenTelemetry package repository and install the system packages on
  Debian, Ubuntu, Fedora, or RHEL and derivatives.
cSpell:ignore: AppStream keyrings metapackage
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

## Next steps

- [Configuration](../configuration/): send telemetry to your Collector or
  backend.
