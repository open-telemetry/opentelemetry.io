---
title: Signed OpenTelemetry packages for Linux, now at packages.opentelemetry.io
linkTitle: Signed Linux packages at packages.opentelemetry.io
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
cSpell:ignore: AlmaLinux debian gpgcheck Mancioppi metapackage Sedchenko
---

In July, we
[announced the first OpenTelemetry system packages](/blog/2026/packaging-first-repo/)
for Linux hosts: install one package, restart your Java, .NET, Node.js, or
Python applications, and they are automatically instrumented. That post came
with two caveats. The repositories were hosted on GitHub Pages, which is not
meant for production workloads, and the packages were not signed, so the install
instructions told APT and DNF to skip signature checks.

Both caveats are now resolved. The packages are built and signed by a hosted
build service and served from a domain the project controls:
`packages.opentelemetry.io`.

## How the packages reach you

The packages are built and signed on the openSUSE
[Open Build Service](https://build.opensuse.org/project/show/home:opentelemetry:stable)
(OBS), in the `home:opentelemetry:stable` project. OBS generates the signing key
and keeps it on its signing server, so the private key is never handled by the
project or its CI.

After each release, a GitHub Actions workflow verifies the signatures and
checksums of what OBS published and copies it, unchanged, to Cloudflare R2 at
`opentelemetry.cdn.cncf.io`. Requests to `packages.opentelemetry.io` are
redirected there. There is one repository per distribution family:

- `https://packages.opentelemetry.io/debian/`
- `https://packages.opentelemetry.io/ubuntu/`
- `https://packages.opentelemetry.io/rpm/`

Pointing your package manager at the project domain, rather than at OBS
directly, means the project can change the build service or storage later
without you having to change the repository address you configured.

Two more things changed along the way. Each package now releases on its own,
when its upstream agent ships or its packaging changes, instead of all packages
together from a single release tag. And the repositories keep previously
released versions installable. The
[publishing design](https://github.com/open-telemetry/opentelemetry-packaging/blob/a7489809a121353b18bc7f966e91cb14dff29f7b/docs/design/package-publishing.md)
has the details.

## Signed repositories

APT and DNF now verify the repository signatures. The `trusted=yes` and
`gpgcheck=0` lines from the first announcement are gone from the instructions.

On Debian, add the signing key and the repository, then install (on Ubuntu,
replace `debian` with `ubuntu` in both URLs):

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

On Fedora, RHEL, and derivatives, download the repository file, which enables
signature checks for both packages and repository metadata:

```sh
sudo curl -fsSL -o /etc/yum.repos.d/opentelemetry.repo \
  https://packages.opentelemetry.io/rpm/opentelemetry.repo
sudo dnf install opentelemetry
```

The [installation guide](/docs/platforms/linux/installation/) covers every
distribution and how to install a single language.

## What's supported

The packages support Debian 12 and newer, Ubuntu 22.04 and newer, Fedora, and
RHEL-compatible distributions from EL 9 onward, such as RHEL, AlmaLinux, and
Rocky Linux. Both `x86_64` and `aarch64` are available.

The `opentelemetry` metapackage installs everything. If you only need some of
it, install the components individually:

- `opentelemetry-injector`
- `opentelemetry-java-autoinstrumentation`
- `opentelemetry-nodejs-autoinstrumentation`
- `opentelemetry-dotnet-autoinstrumentation`
- `opentelemetry-python-autoinstrumentation`

The language packages only suggest the injector; they don't depend on it. If you
install a language package on its own, the agent is on disk, but nothing loads
it into your applications. Install `opentelemetry-injector` alongside it.

## Migrating from the GitHub Pages repositories

The GitHub Pages repositories from the first announcement have been retired
([opentelemetry-packaging#230](https://github.com/open-telemetry/opentelemetry-packaging/pull/230)),
and they no longer exist.

If you followed the July instructions, the migration is one extra step at most.
On Debian and Ubuntu, remove the old source file and then add the new repository
as shown above:

```sh
sudo rm /etc/apt/sources.list.d/opentelemetry.list
```

On Fedora, RHEL, and derivatives, the new repository file has the same path as
the old one, so downloading it overwrites the old configuration. No extra step
is needed.

## Known limitations

On EL 9 (RHEL 9, AlmaLinux 9, Rocky Linux 9), the default `python3` is Python
3.9, which the Python auto-instrumentation does not support. To instrument
Python applications there, run them on a newer interpreter from AppStream, such
as `python3.11`. We track a better solution in
[opentelemetry-packaging#217](https://github.com/open-telemetry/opentelemetry-packaging/issues/217).

The OpenTelemetry Collector is not part of the `opentelemetry` metapackage yet.
Out of the box, the auto-instrumentation exports OTLP to `localhost`, and we
recommend running a Collector on the host to receive the telemetry and forward
it to your backend. Follow
[Install the Collector on Linux](/docs/collector/install/binary/linux/), then
see [Configuration](/docs/platforms/linux/configuration/) for how to point the
SDKs at the Collector or directly at a backend.

## Tell us how it goes

Install the packages on a test host and tell us what works and what doesn't.
Open an issue in the
[opentelemetry-packaging](https://github.com/open-telemetry/opentelemetry-packaging/issues)
repository, find us in the
[#otel-packaging channel](https://cloud-native.slack.com/archives/C0AD17NMBLZ)
of the CNCF Slack, or join the Packaging SIG meeting,
[weekly on Thursdays at 8:00 AM PT](https://github.com/open-telemetry/community/blob/4fd806eafaa0d379a98eedd45ce11e47c92921f4/sigs.md?from_branch=main#packaging).
