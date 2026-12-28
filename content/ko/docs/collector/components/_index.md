---
title: 컴포넌트
description:
  오픈텔레메트리 컬렉터 컴포넌트 - 리시버, 프로세서, 익스포터, 커넥터, 확장 기능
weight: 22
default_lang_commit: 23cd343b87353b0c0a87857d9c60fabc37ef88fe
---

오픈텔레메트리(OpenTelemetry) 컬렉터(Collector)는 텔레메트리(telemetry) 데이터를
처리하는 여러 컴포넌트로 구성된다. 컴포넌트마다 데이터 파이프라인에서 맡은
역할이 다르다.

## 컴포넌트 유형 {#component-types}

- **[리시버(receiver)](receiver/)** - 여러 소스에서 다양한 형식의 텔레메트리
  데이터를 수집한다.
- **[프로세서(processor)](processor/)** - 텔레메트리 데이터를 변환하고
  필터링하며 추가 정보로 보강한다.
- **[익스포터(exporter)](exporter/)** - 텔레메트리 데이터를
  옵저버빌리티(observability) 백엔드로 전송한다.
- **[커넥터(connector)](connector/)** - 한 파이프라인에서는 익스포터로, 다른
  파이프라인에서는 리시버로 동작해 두 파이프라인을 연결한다.
- **[확장 기능(extension)](extension/)** - 상태 확인 등 부가 기능을 제공한다.
