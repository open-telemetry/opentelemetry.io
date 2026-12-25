---
title: 빠른 시작
description: 몇 분 만에 텔레메트리를 설정하고 수집해 보자!
aliases: [getting-started]
weight: 1
default_lang_commit: 51e300212ab0e50fc87d96726fcae3ba865b2332
cSpell:ignore: docker dokey gobin okey telemetrygen
---

<!-- markdownlint-disable ol-prefix blanks-around-fences -->

오픈텔레메트리 컬렉터(Collector)는
[트레이스(traces)](/docs/concepts/signals/traces/),
[메트릭(metrics)](/docs/concepts/signals/metrics/),
[로그(logs)](/docs/concepts/signals/logs/)와 같은 텔레메트리 데이터를 수신하고
처리한 뒤, 컴포넌트 파이프라인을 통해 하나 이상의 옵저버빌리티(observability)
백엔드로 전달한다.

> [!NOTE]
>
> 이 빠른 시작 데모는 기본적인 로컬 환경을 구성한다. 프로덕션용 환경을 구축하는
> 것이 아니라 컬렉터의 작동 방식을 보여주기 위한 목적이다.

이 가이드에서는 다음 작업을 수행한다.

- 오픈텔레메트리 컬렉터의 로컬 인스턴스 시작
- 트레이스 데이터 생성 및 컬렉터로 전송
- 컬렉터가 데이터를 수신하고 처리하는지 확인

이 과정을 마치면 로컬 머신에서 실행되는 간단한 파이프라인을 구축하게 되며,
옵저버빌리티 스택에서 컬렉터가 어떤 역할을 하는지 더 잘 이해할 수 있다. 시작하기
전에 더 자세한 배경지식이 필요하다면 [컬렉터(Collector)](/docs/collector) 개요를
참고한다.

## 사전 요구 사항 {#prerequisites}

시작하기 전에 환경에 다음 도구가 설치되어 있는지 확인한다.

- [Docker](https://www.docker.com/) 또는 호환되는 컨테이너 런타임 — 컬렉터를
  실행하는 데 사용된다.
- [Go](https://go.dev/), 최신 마이너 버전 2개 중 하나 — 텔레메트리 생성기를
  설치하는 데 사용된다.
- [`GOBIN` 환경 변수][gobin] 설정 — 설치된 Go 바이너리를 PATH에서 사용할 수
  있도록 한다[^1].

`GOBIN`이 설정되어 있지 않다면 다음 명령을 실행한다.

```sh
export GOBIN=${GOBIN:-$(go env GOPATH)/bin}
```

이 가이드는 `bash` 명령어를 기준으로 작성되었다. 다른 셸을 사용하는 경우 명령어
구문을 환경에 맞게 조정해야 할 수 있다.

[^1]:
    자세한 내용은 [Your first program](https://go.dev/doc/code#Command)을
    참고한다.

## 환경 설정 {#set-up-the-environment}

1. 오픈텔레메트리 컬렉터 코어
   [배포판(distribution)](/docs/collector/distributions/)의 Docker 이미지를
   가져온다(pull).

   ```sh
   docker pull otel/opentelemetry-collector:{{% param vers %}}
   ```

2. 텔레메트리를 생성하는 클라이언트를 시뮬레이션하기 위해 사용할
   [telemetrygen][]을 설치한다.

   ```sh
   go install github.com/open-telemetry/opentelemetry-collector-contrib/cmd/telemetrygen@latest
   ```

## 텔레메트리 생성 및 수집 {#generate-and-collect-telemetry}

3. 컬렉터를 시작한다.

   ```sh
   docker run \
     -p 127.0.0.1:4317:4317 \
     -p 127.0.0.1:4318:4318 \
     -p 127.0.0.1:55679:55679 \
     otel/opentelemetry-collector:{{% param vers %}} \
     2>&1 | tee collector-output.txt
   ```

   위 명령은 컬렉터를 로컬에서 실행하고 세 개의 포트를 연다.
   - `4317` — gRPC 기반 OTLP (대부분의 SDK 기본값)
   - `4318` — HTTP 기반 OTLP (gRPC를 지원하지 않는 클라이언트용)
   - `55679` — ZPages (브라우저에서 열 수 있는 내장 디버그 UI)

4. 별도의 터미널에서 트레이스를 생성한다.

   ```sh
   $GOBIN/telemetrygen traces --otlp-insecure --traces 3
   ```

   트레이스가 전송되었음을 확인하는 다음과 같은 출력이 표시된다.

   ```text
   2024-01-16T14:33:15.692-0500  INFO  traces/worker.go:99  traces generated  {"worker": 0, "traces": 3}
   2024-01-16T14:33:15.692-0500  INFO  traces/traces.go:58  stop the batch span processor
   ```

5. 컬렉터 터미널로 돌아가면 다음과 유사한 트레이스 수집(ingest) 로그를 확인할 수
   있다.

   ```console
   $ grep -E '^Span|(ID|Name|Kind|time|Status \w+)\s+:' ./collector-output.txt
   Span #0
       Trace ID       : f30faffbde5fcf71432f89da1bf7bc14
       Parent ID      : 6f1ff7f9cf4ec1c7
       ID             : 8d1e820c1ac57337
       Name           : okey-dokey
       Kind           : Server
       Start time     : 2024-01-16 14:13:54.585877 +0000 UTC
       End time       : 2024-01-16 14:13:54.586 +0000 UTC
       Status code    : Unset
       Status message :
   Span #1
       Trace ID       : f30faffbde5fcf71432f89da1bf7bc14
       Parent ID      :
       ID             : 6f1ff7f9cf4ec1c7
       Name           : lets-go
       Kind           : Client
       Start time     : 2024-01-16 14:13:54.585877 +0000 UTC
       End time       : 2024-01-16 14:13:54.586 +0000 UTC
       Status code    : Unset
       Status message :
   ...
   ```

6. <kbd>Control-C</kbd>를 눌러 컬렉터를 중지한다.

## 다음 단계 {#next-steps}

지금까지 로컬에서 컬렉터를 실행하고 텔레메트리가 종단 간(end-to-end)으로
처리되는 과정을 살펴보았다. 이제 실제 운영 환경에서 컬렉터가 어떻게 사용되는지
자세히 알아보자.

- [구성](/docs/collector/configuration): 컬렉터 구성 파일의 작동 방식과 Jaeger
  또는 Prometheus 같은 실제 백엔드에 연결하는 방법을 알아본다.
- [배포 패턴](/docs/collector/deploy/): 컬렉터를 에이전트(agent)로 실행하는 것과
  게이트웨이(gateway)로 실행하는 것의 차이점을 이해한다.
- [컬렉터 설치](/docs/collector/install/): Docker 외에 바이너리 및 Kubernetes를
  포함한 다양한 설치 옵션을 살펴본다.
- [컴포넌트 레지스트리](/ecosystem/registry/?language=collector): 파이프라인을
  확장하는 데 사용할 수 있는 리시버(receiver), 프로세서(processor),
  익스포터(exporter)를 둘러본다.

[gobin]: https://pkg.go.dev/cmd/go#hdr-Environment_variables
[telemetrygen]:
  https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/cmd/telemetrygen
