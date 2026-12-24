---
title: Dependency management
description: >-
  Install contracts, Hugo version requirements, update recipes, and supply-chain
  controls for the site's dependencies
weight: 5
cSpell:ignore: EBADENGINE ERESOLVE
---

npm dependencies are pinned by the committed `package-lock.json`, and installs
run only reviewed lifecycle scripts. Hugo comes from outside the npm registry,
at a [version pinned separately](#hugo-docsy). For the threat model and
rationale behind these controls, see [Supply-chain security][].

## Install contracts

CI, the devcontainer, and Netlify install lock-exact and script-free. A separate
step, `install:hugo`, then gets the [pinned Hugo binary](#hugo-download).
Installs keep optional dependencies: npm delivers platform-specific binaries
(for example, the Dart Sass compiler in `sass-embedded`) as optional
dependencies selected by `os`/`cpu`, so omitting them breaks the build. Per
environment:

- **CI**: `npm run ci:min`; jobs that build the site follow with
  `npm run ci:prepare`.
- **Devcontainer**: `npm run install:safe`, the same contract.
- **Netlify**: `npm run install:safe`, run by the [Netlify][] build command
  after the [inert auto-install](#inert-netlify-auto-install), between
  clean-working-tree checks.
  - Lock drift or any other Git-visible change fails the build.
  - For failures on paths the install never touched, see
    [Stale Netlify build cache](#netlify-build-cache) below.
- **Local**: `npm run install:safe`, or a standard `npm install`, which follows
  the lock while it agrees with `package.json` and gates lifecycle scripts by
  the [allowlist](#lifecycle-script-allowlist) rather than disabling them; see
  [local setup][]. A standard install gets Hugo through the root `postinstall`
  script; where your npm config disables scripts, use `npm run install:safe`
  instead.

The nested [Docsy][] theme setup follows the same contract: the `prepare` step
invokes Docsy's own lock-exact, script-free theme-dependency install.

### Stale Netlify build cache {#netlify-build-cache}

Netlify keeps a build cache per [deploy context][]:

- One for production
- One per **head branch name** for Deploy Previews, seeded from the production
  cache on the name's first build. Cache lineages die only by explicit clear:
  branch deletion is invisible to Netlify, so a branch recreated under the same
  name (recycled bot-branch names included) re-attaches to the old cache.

Each cache [includes a clone of the repository][], and checking out a commit
that drops a git submodule leaves the submodule's working tree in place, so a
removed submodule can ride a cache back into later builds as untracked residue
and fail the clean-working-tree checks: the deploy log shows the path in a
`??`-prefixed status line.

Clear the affected [build cache][] rather than adding the path to `.gitignore`:

- **Production**:
  - Clear cache and deploy site, under **Deploys** > **Trigger deploy**.
- **Deploy Previews**: each already-built branch holds its own cache copy,
  untouched by a production clear after the fact.
  - Clear it from the PR's latest deploy page with **Retry** > **Clear cache and
    retry with latest branch commit**. There is no bulk clear across branches.

> [!IMPORTANT]
>
> After removing a git submodule, clear the production build cache as part of
> the removal, before the residue seeds per-branch caches. Also clear the
> lineage of any recycled bot-branch name; a production clear never reaches it.

## Hugo, Docsy, and Dart Sass {#hugo-docsy}

This site is built using the [Hugo][] static site generator and the [Docsy][]
theme for technical documentation. [Dart Sass][docsy-install-sass] is used to
compile the site's CSS.

Two Hugo versions are tracked in the repository:

- **Pinned version**: `config.hugo` in [`package.json`][], the exact version
  used to build the site, which [`install:hugo` downloads](#hugo-download)
- [Minimum Hugo version](#min-hugo-version) required to build the site

Dart Sass, the `sass-embedded` package, can run ahead of the version that the
site's Docsy release pins, within the same major version. A new major version
can break the theme's styles, so it waits for a Docsy release that supports it
and is then updated by hand; [Renovate][] doesn't propose it.

### Minimum Hugo version {#min-hugo-version}

The minimum Hugo version this site can be built with:

- It is declared as `module.hugoVersion.min` in [`module-template.yaml`][].
- Below it, Hugo warns at build time, and the [build-log check][] turns the
  warning into a CI failure.

It matches the minimum Hugo version required by [Docsy][], except when this site
depends on a later Hugo feature or fix, with each such feature or fix named
here:

- **0.166.0**. The mount `files` patterns use the fixed glob engine semantics of
  `**/`, which no longer matches zero directories.

## Updating dependencies {#updating}

### Overview

Maintainers update [Hugo and Docsy](#hugo-docsy) by hand, driven by Docsy
releases; for Hugo, see [Hugo update](#hugo-update). All other routine version
bumps arrive as [Renovate][] PRs, gated by the
[release cooldown](#release-cooldown) and grouped by update type:

- Patch groups merge automatically after the longer cooldown.
- Minor and major updates merge after review.
- The [OpenTelemetry npm packages](#peer-coupled-packages) arrive as one PR
  instead.

Known-vulnerability fixes arrive alert-driven
([Security updates](#security-updates)). The remaining cases are manual; commit
a dependency change in `package.json` together with its regenerated lock.

### Manifest changes {#manifest-changes}

Whether you edited `package.json` by hand or bumped every version with
`npm run update:packages` (the [release cooldown](#release-cooldown) applies to
the registry versions offered), reconcile the lock with the changed manifest:

```sh
npm install --package-lock-only --ignore-scripts
```

Unlike `npm update` (below), this command rewrites only the lock entries your
manifest edit affects. That can be more than the packages you edited: when a
bumped package is replaced, its own transitive dependencies (those no other
package depends on) can be re-resolved to the newest versions their ranges and
the cooldown admit, so review the whole lock delta.

A merge conflict on the lock file takes the same recipe: keep the `main` version
and rerun the command.

### Script-bearing packages

When a dependency change adds a package with install scripts, or bumps a package
that has an approval, review them under the [script policy][]:

1. Run `npm view PACKAGE_NAME@VERSION scripts`, with the locked name and version
   for _`PACKAGE_NAME`_ and _`VERSION`_. Read the files that the version's
   install scripts (`preinstall`, `install`, `postinstall`) run, without running
   them: `npm run ci:min` installs the locked tree under `node_modules` and runs
   no script.
2. Update `allowScripts` in [`package.json`][] with the
   [dependency change](#updating):
   - Use `"PACKAGE_NAME": false` if no site workflow needs the scripts during
     setup.
   - Use `"PACKAGE_NAME@VERSION": true` only if a site workflow requires them as
     a setup step and all of them pass review. Approval alone runs nothing on a
     script-free [install path](#install-contracts): the path must also run
     them.
   - For a new entry, add its reason to the
     [current entries](#lifecycle-script-allowlist).
   - For obsolete entries, see [Supply-chain audit](#audit).
3. Run `npm run test:local-tools` and `npm run install:safe`. Explain in the PR
   why setup needs the scripts or how it works without them.

### Peer-coupled packages

Among the OpenTelemetry npm packages (`@opentelemetry/*`), the SDK packages
accept only a narrow range of `@opentelemetry/api` versions, a single minor
since the SDK's 3.0, and `@opentelemetry/instrumentation` shares that range. The
exporter and web auto-instrumentations depend on the SDK packages of their own
release. A partial set of a coordinated release fails lock regeneration with
`ERESOLVE` when it crosses the API boundary, and can otherwise resolve with
duplicate OpenTelemetry packages nested in the lock.

Left to the shared groups, a release that spans update types (an SDK major with
its API minor) splits between a major PR and the shared minor group, and the
failed lock holds up the minor group's unrelated bumps. The
`OpenTelemetry npm packages` rule in [`.github/renovate.jsonc`][] groups every
`@opentelemetry/*` update, across update types, into one PR. That PR:

- **Merges under the [shared policy](#updating)**: a patch-only set
  automatically, any other set after review.
- **Can't be closed to defer a release**: a PR whose updates have different
  target versions is recreated on the next run.
- **Can arrive partial yet green**: its updates may clear the
  [cooldown](#release-cooldown) on different runs (a staggered publish, or the
  patch members' longer cooldown); check its package list against the release,
  and let Renovate add the rest as they age in.

### Hugo update

Hugo is updated in tandem with Docsy's [official
support][docsy-official-support] requirements, based on the currently used Docsy
version.

To update the Hugo version:

1. Determine the required Hugo version from the appropriate [Docsy upgrade
   guide][].
2. Set `config.hugo` in `package.json` to the required Hugo version.
3. Run `npm run install:hugo`.
4. Follow the instructions in [Minimum Hugo version](#min-hugo-version) to raise
   the minimum Hugo version if necessary.

To build with another Hugo version _`TEST_VERSION`_ for testing purposes:

- Run `npm run _install:hugo -- TEST_VERSION` to install the test version.
- To use `hugo` on your `PATH`, run `npm run uninstall:hugo`.

Either way, as a safeguard, the [built-site tests][] (`npm run test:public`)
fail when a test version of Hugo was used to build the site. To restore the
official site version of Hugo, run `npm run install:hugo`, then rebuild.

### Transitive refreshes {#transitive-refresh}

No schedule re-resolves the lock wholesale ([resolution is
deliberate][deliberate]). To refresh transitive dependencies, run the following
on demand at the repository root (the lock also covers the
`scripts/generate-community-data` workspace):

```sh
npm update --package-lock-only --ignore-scripts
```

To refresh only some packages, name them:

```sh
npm update --package-lock-only --ignore-scripts PACKAGE_NAME
```

Replace _`PACKAGE_NAME`_ with the package (or packages) to refresh.

Either way, review the whole refreshed lock: npm also moves whatever the
selected versions require, and because it honors the manifests' declared ranges,
a parent that widens a range can pull in a new transitive major.

The [release cooldown](#release-cooldown) applies, with a sharp edge: a
dependency whose only satisfying versions are younger than the cooldown (an
exact pin is the common case) fails the whole resolution (`ETARGET`) until one
ages. When the young release is one you reviewed and vouch for, exempt that name
alone; the cooldown stays on for the rest of the tree:

```sh
npm_config_min_release_age_exclude=PACKAGE_NAME \
  npm update --package-lock-only --ignore-scripts
```

Keep the exemption per-invocation; a standing entry in [`.npmrc`][] would
permanently waive the cooldown for that name.

### Unexpected lock changes {#lock-drift}

If the lock changed but you didn't change dependencies (a `postinstall` check
warns when an install does this), that signals drift: restore the lock and
investigate rather than committing the rewrite.

### Security updates {#security-updates}

Known-vulnerability fixes don't wait for the weekly update PRs; they arrive
alert-driven:

- **GitHub [Dependabot security updates][]**: a repository-side setting (no
  `dependabot.yml`), able to patch direct and transitive dependencies; for npm
  that can mean rewriting parent manifest entries, not only the lock.
- **[Renovate][] vulnerability-alert PRs**: opened immediately, for direct
  dependencies.

The overlap is deliberate; an occasional duplicate PR is accepted. With
scheduled lock re-resolves [disabled by design][deliberate], these alert-driven
paths are the only automated route for transitive fixes, so the repository-side
setting stays on. When neither opens a PR, a maintainer refreshes the package
[by name](#transitive-refresh): the manual route. The two paths meet the
[release cooldown](#release-cooldown) differently:

- Dependabot security updates deliberately override every release-age gate
  (`.npmrc` included): a fix version younger than the cooldown can land, and
  vetting it is the reviewing maintainer's job.
- Renovate's PR is subject to the `.npmrc` gate when it regenerates the lock, so
  a younger-than-cooldown fix arrives as a failed artifact update; adopting it
  early takes the [scoped exemption](#transitive-refresh) run by a maintainer.

When a parent's declared range excludes the fixed version, no refresh can reach
it. Bump the parent if a release admits the fix; otherwise add a root
[`overrides`][] entry with its row in the audit's `REVIEWED_OVERRIDES` register,
and [reconcile the lock](#manifest-changes). The audit fails when the parent's
declared range moves, prompting a [reassessment](#audit).

## Supply-chain controls {#controls}

### Supply-chain audit {#audit}

The supply-chain audit test, [`scripts/supply-chain-audit.test.mjs`][], verifies
the controls below, and each [security override](#security-updates), from
committed files alone on every `test:local-tools` run, so a regressed control
fails a test rather than waiting for an incident. For the verification
principles behind the audit itself, see its
[design page](../../design/supply-chain-audit/).

When the audit fails on your PR, the assertion message states the expected
condition; the common cases:

- **You bumped a dependency that has an `allowScripts` approval**. Follow
  [script-bearing packages](#script-bearing-packages); the failure message names
  the newly locked version.
- **A bump removed a package's install script**. Remove the package's
  `allowScripts` entry, approval or denial: the audit accepts an entry only for
  a locked package that has an install script.
- **Your change moved a security override's parent range**. If the new range
  admits the fixed version, drop the override,
  [reconcile the lock](#manifest-changes), confirm no copy below the row's
  `firstFixed` remains, then drop the row; otherwise update the row's
  `parentRange`.
- **A bot bumped a security override**. Update the row's `spec`, and its
  `firstFixed` and advisory IDs when the bump answers a new advisory.
- **A dependency resolves from outside the npm registry**, from a Git or tarball
  URL, for example. Take it from the registry: every locked dependency, direct
  or transitive, must be the registry tarball of its own name and version, with
  a SHA-512 integrity hash.
- **You changed an install-path script, `.npmrc`, or `netlify.toml`**. That
  failure is the point. The audit pins the install surface so that every change
  to it gets a deliberate review. Update the corresponding assertion together
  with your change, and say why in the PR.

Never loosen an assertion just to get to green: each one enforces a control on
this page, so first work out which control your change relaxes.

Out of the audit's scope: <a id="audit-out-of-scope"></a>

- GitHub workflow files: trigger and token privileges are reviewed per workflow,
  in [CI workflows][ci-security]
- [Renovate][] configuration ([`.github/renovate.jsonc`][]): reviewed like code,
  not audit-pinned
- The [Docsy][] theme's own dependency install (audited upstream)
- The build-half npm scripts past the install boundary: they run the site's own
  code wholesale and change under normal development

### Release cooldown

Version resolution ignores releases younger than the configured minimum age.

- **Enforcement**: `min-release-age` in [`.npmrc`][]. The
  `scripts/generate-community-data` subproject is an npm workspace rather than a
  separate lock home, so the root `.npmrc` and lock govern its resolution too.
- **Scope**:
  - Only resolving operations are affected; lock-exact installs (`npm ci`) don't
    resolve versions.
  - npm gives project config precedence over user config, so a stricter cooldown
    in your user `.npmrc` is relaxed to the project value here; to keep yours
    for an invocation, set the `npm_config_min_release_age` environment
    variable, which outranks both.
- **[Renovate][]**: applies its own cooldown to the update PRs it opens, set by
  `minimumReleaseAge` in [`.github/renovate.jsonc`][]; longer for the updates
  that [merge without human review](#updating). The preset-supplied 3-day npm
  cooldown (`security:minimumReleaseAgeNpm`) is excluded so that it can't
  override these ages, its age exemptions included; caution: an upstream rename
  of that preset would silently re-admit it. Update types Renovate can't date
  (such as `pin`, `replacement`, `rollback`) fall outside its cooldown: their
  PRs open normally, at most showing a permanently pending stability status (not
  a required check), so normal review is the gate.

### Lifecycle-script allowlist

Installs run a package's lifecycle scripts only when its exact name and version
are listed in the `allowScripts` allowlist:

- **Enforcement**: the `allowScripts` map in [`package.json`][], made
  fail-closed by `strict-allow-scripts` in [`.npmrc`][].
- **Where it fires**: on script-enabled installs only, which here means a local
  `npm install` run without `--ignore-scripts`. On the script-free
  [install paths](#install-contracts), the [audit](#audit) holds the allowlist
  to the lock instead.
- **Denials**:
  - An entry set to `false` records a reviewed denial: the package installs, its
    script is skipped.
  - Denials grant nothing, so they cover the package by name, across versions.
- **Current entries**:
  - `puppeteer`, denied: its script downloads browsers, and the [double-check
    probe][] takes Chrome from `CHROME_PATH` or installs it on demand.
  - `@parcel/watcher`, denied: an optional dependency of `sass`, the fallback
    that `sass-embedded` installs only where it has no prebuilt compiler; its
    script builds from source only on request.
- **Local masking**: `ignore-scripts=true` in your user `.npmrc` makes a plain
  local `npm install` script-free, so that path skips the allowlist; the
  [audit](#audit) checks the repository's posture regardless of your user
  config.

### npm version floor

Installs fail when the active npm is older than the engines floor: the oldest
version that supports the controls above.

- **Enforcement**:
  - `engines` in [`package.json`][] sets the floor. Below it, npm lacks some or
    all of the allowlist's enforcement, or the `min-release-age-exclude` setting
    that the [transitive-refresh exemption](#transitive-refresh) relies on; the
    comment beside `engines` names the releases. Versions without `allowScripts`
    support ignore the field silently, so a script-enabled install runs every
    install script.
  - `engine-strict` in [`.npmrc`][] turns npm's `EBADENGINE` warning into a
    refusal.
- **Floor policy**:
  - The floor rises as npm fixes enforcement gaps in the controls.
  - The committed `.nvmrc` pins a Node.js release whose bundled npm satisfies
    the floor, so CI, Netlify, and `nvm`-managed local setups pass it by
    construction; [Renovate][] keeps the pin updated. (A floating `.nvmrc` such
    as `lts/*` can't promise this: CI runners resolve it from possibly stale
    caches.)

### Hugo download

`install:hugo` uses the installer package [`@docsy/hugo-gh-installer`][] to
download the Hugo standard edition at the [pinned version](#hugo-docsy) from
Hugo's GitHub releases, outside the npm lock. The [audit](#audit) pins the
scripts that pass the version to the installer.

### Inert Netlify auto-install

Netlify's [automatic install][netlify-deps] at the start of a build is
neutralized by [`NPM_FLAGS`][netlify-deps] in [`netlify.toml`][]:

- `--dry-run`: npm resolves and logs what an install would change, but writes
  nothing.
- `--ignore-scripts`: lifecycle scripts stay disabled by explicit instruction,
  not as a side effect of the dry run.

**Scope**: `NPM_FLAGS` is a Netlify build setting, not npm config; it applies
only to the automatic install, never to the build command's npm runs.

**Defense in depth**: the [real install][install contracts] is `npm ci`, which
replaces `node_modules` wholesale, so auto-install or build-cache residue there
does not survive into the build even though `node_modules` is invisible to the
clean-working-tree checks (they see only Git-visible changes).

### No bare npx

Repository wiring (package scripts, CI, helper scripts, contributor docs) never
invokes a bin as `npx BIN`: on a stale or missing `node_modules`, `npx` falls
back to the public registry and executes whatever package holds that name. Its
install prompt is no defense: it's skipped in non-interactive contexts and
invites a reflexive yes elsewhere. Localized copies of contributor docs catch up
with this rule through [drift tracking][].

- **Instead**:
  - Package scripts invoke dependency-provided bins directly; npm puts
    `node_modules/.bin` on their `PATH`, and a missing bin fails loudly with
    zero registry traffic.
  - Contexts without that `PATH` entry (docs, standalone scripts) use
    `npm exec --no -- BIN`, which never installs.
- **Enforcement**: review discipline; there is no automated check.

<!-- prettier-ignore-start -->
[`.github/renovate.jsonc`]: https://github.com/open-telemetry/opentelemetry.io/blob/main/.github/renovate.jsonc
[`.npmrc`]: https://github.com/open-telemetry/opentelemetry.io/blob/main/.npmrc
[`@docsy/hugo-gh-installer`]: https://github.com/docsy/hugo-gh-installer
[`module-template.yaml`]: https://github.com/open-telemetry/opentelemetry.io/blob/main/config/_default/module-template.yaml
[`netlify.toml`]: https://github.com/open-telemetry/opentelemetry.io/blob/main/netlify.toml
[`overrides`]: https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#overrides
[`package.json`]: https://github.com/open-telemetry/opentelemetry.io/blob/main/package.json
[`scripts/supply-chain-audit.test.mjs`]: https://github.com/open-telemetry/opentelemetry.io/blob/main/scripts/supply-chain-audit.test.mjs
[build cache]: https://docs.netlify.com/build/configure-builds/troubleshooting-tips/
[build-log check]: https://github.com/open-telemetry/opentelemetry.io/blob/main/scripts/check-build-log.sh
[built-site tests]: ../../testing/#test-categories
[ci-security]: ../ci-workflows/#security-model
[deliberate]: ../../design/supply-chain-security/#deliberate
[Dependabot security updates]: https://docs.github.com/en/code-security/dependabot/dependabot-security-updates/about-dependabot-security-updates
[deploy context]: https://docs.netlify.com/deploy/deploy-overview/#deploy-contexts
[Docsy upgrade guide]: https://www.docsy.dev/tags/hugo/
[docsy-install-sass]: https://www.docsy.dev/docs/get-started/docsy-as-module/installation-prerequisites/#install-dart-sass
[docsy-official-support]: https://www.docsy.dev/project/about/changelog/#official-support
[Docsy]: https://www.docsy.dev/
[double-check probe]: ../link-checking/#double-check
[drift tracking]: /docs/contributing/localization/#track-changes
[Hugo]: https://gohugo.io/
[includes a clone of the repository]: https://answers.netlify.com/t/what-does-clear-cache-and-deploy-site-do-specifically/9419/2
[install contracts]: #install-contracts
[local setup]: /docs/contributing/development/#local-setup
[netlify-deps]: https://docs.netlify.com/build/configure-builds/manage-dependencies/#npm
[Netlify]: https://www.netlify.com/
[Renovate]: https://docs.renovatebot.com/
[script policy]: ../../design/supply-chain-security/#scripts
[Supply-chain security]: ../../design/supply-chain-security/
<!-- prettier-ignore-end -->
