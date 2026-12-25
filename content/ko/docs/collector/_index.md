---
title: 컬렉터
description: 텔레메트리 데이터를 수신, 처리 및 내보내기 위한 벤더 중립적인 방법.
aliases: [collector/about]
sidebar_root_for: children
cascade:
  vers: 0.167.0
weight: 270
default_lang_commit: d558317f9346023d49bf7fd1fecafef36601730c
---

![Jaeger, OTLP 및 Prometheus가 통합된 오픈텔레메트리 컬렉터 다이어그램](img/otel-collector.svg)

## 소개 {#introduction}

오픈텔레메트리 컬렉터는 텔레메트리 데이터를 수신, 처리 및 내보내는 방법에 대한
벤더 중립적인 구현을 제공한다. 이를 통해 여러 에이전트나 컬렉터를 실행, 운영 및
유지 관리할 필요가 없어진다. 또한 향상된 확장성으로 동작하며, 오픈소스
옵저버빌리티(observability) 데이터 형식(예: Jaeger, Prometheus, Fluent Bit 등)을
지원하여 하나 이상의 오픈소스 또는 상용 백엔드로 데이터를 전송할 수 있다.

## 목표 {#objectives}

- _사용성(Usability)_: 합리적인 기본 구성을 제공하며, 주요 프로토콜을 지원하고,
  별도 설정 없이 즉시 실행 및 수집할 수 있다.
- _성능(Performance)_: 다양한 부하 및 구성 환경에서도 매우 안정적이고 뛰어난
  성능을 발휘한다.
- _옵저버빌리티(Observability)_: 관측 가능한 서비스의 모범 사례를 보여준다.
- _확장성(Extensibility)_: 핵심 코드를 수정하지 않고도 사용자 정의가 가능하다.
- _통합성(Unification)_: 단일 코드베이스로 구성되어 에이전트 또는 컬렉터 형태로
  배포할 수 있으며, 트레이스(traces), 메트릭(metrics), 로그(logs)를 모두
  지원한다.

## 컬렉터 사용 시기 {#when-to-use-a-collector}

대부분의 언어별 계측(instrumentation) 라이브러리에는 주요 백엔드 및 OTLP용
익스포터(exporter)가 포함되어 있다. 그렇다면 다음과 같은 의문이 들 수 있다.

> 각 서비스가 백엔드로 데이터를 직접 전송하는 대신, 어떤 상황에서 컬렉터를
> 사용하여 데이터를 전송해야 할까?

오픈텔레메트리를 처음 사용해 보거나 시작하는 단계에서는 데이터를 백엔드로 직접
전송하는 것이 가치를 빠르게 확인하는 좋은 방법이다. 또한 개발 환경이나 소규모
환경에서는 컬렉터 없이도 충분한 결과를 얻을 수 있다.

하지만 일반적으로는 서비스와 함께 컬렉터를 사용하는 것을 권장한다. 컬렉터를
사용하면 서비스가 데이터를 빠르게 오프로드할 수 있으며, 재시도(retries), 일괄
처리(batching), 암호화 또는 민감한 데이터 필터링과 같은 추가 처리를 컬렉터가
대신 수행할 수 있기 때문이다.

또한 [컬렉터 설정](quick-start)은 생각보다 훨씬 간단하다. 각 언어의 기본 OTLP
익스포터는 로컬 컬렉터 엔드포인트를 기본값으로 가정하므로, 컬렉터를 실행하기만
하면 자동으로 텔레메트리 수신을 시작한다.

## 컬렉터 보안 {#collector-security}

컬렉터가 안전하게 [호스팅][hosted]되고 [구성][configured]되도록 모범 사례를
따른다.

## 상태 {#status}

핵심 컬렉터 컴포넌트들의 [안정성 수준][stability levels]이 현재 혼합되어
있으므로, **컬렉터**의 상태는 [혼합(mixed)][mixed]이다.

**컬렉터 컴포넌트**는 성숙도 수준이 각각 다르다. 각 컴포넌트의 안정성은 해당
컴포넌트의 `README.md`에 문서화되어 있다. 사용 가능한 모든 컬렉터 컴포넌트
목록은 [레지스트리][registry]에서 확인할 수 있다.

컬렉터 소프트웨어 아티팩트는 대상 사용자층에 따라 일정 기간 동안 지원이
보장된다. 이 지원에는 최소한 치명적인 버그 및 보안 문제에 대한 수정이 포함된다.
자세한 내용은
[지원 정책](https://github.com/open-telemetry/opentelemetry-collector/blob/main/VERSIONING.md)을
참고한다.

## 배포판 및 릴리스 {#releases}

[최신 릴리스][latest release]를 포함한 컬렉터 배포판 및 릴리스에 대한 자세한
내용은 [배포판](distributions/)을 참고한다.

[configured]: /docs/security/config-best-practices/
[hosted]: /docs/security/hosting-best-practices/
[latest release]:
  https://github.com/open-telemetry/opentelemetry-collector-releases/releases/latest
[mixed]: /docs/specs/otel/document-status/#mixed
[registry]: /ecosystem/registry/?language=collector
[stability levels]:
  https://github.com/open-telemetry/opentelemetry-collector#stability-levels
