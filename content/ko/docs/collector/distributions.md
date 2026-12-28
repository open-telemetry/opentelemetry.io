---
title: 배포판
weight: 25
default_lang_commit: 23cd343b87353b0c0a87857d9c60fabc37ef88fe
---

오픈텔레메트리(OpenTelemetry) 프로젝트는 현재 사전 빌드된 컬렉터(Collector)
[배포판][distributions]을 제공한다. 각 배포판에 포함된 컴포넌트는 해당 배포판의
`manifest.yaml`에서 확인할 수 있다.

[distributions]:
  https://github.com/open-telemetry/opentelemetry-collector-releases/tree/main/distributions

{{% ecosystem/distributions-table filter="first-party-collector" %}}

## 사용자 정의 배포판 {#custom-distributions}

오픈텔레메트리 프로젝트가 제공하는 기존 배포판이 요구 사항에 맞지 않을 수 있다.
예를 들어 더 작은 바이너리가 필요하거나,
[인증기 확장 기능](/docs/collector/extend/custom-component/extension/authenticator),
[리시버](/docs/collector/extend/custom-component/receiver), 프로세서, 익스포터,
[커넥터](/docs/collector/extend/custom-component/connector)와 같은 사용자 정의
기능을 구현해야 할 수 있다. 배포판 빌드에 사용하는 도구인
[ocb](/docs/collector/extend/ocb/)(OpenTelemetry Collector Builder)를 사용해
자체 배포판을 빌드할 수 있다.

## 서드파티 배포판 {#third-party-distributions}

일부 조직은 추가 기능을 제공하거나 사용 편의성을 개선한 컬렉터 배포판을
제공한다. 다음은 서드파티가 유지 관리하는 컬렉터 배포판 목록이다.

{{% ecosystem/distributions-table filter="third-party-collector" %}}

## 컬렉터 배포판 등록하기 {#how-to-add}

컬렉터 배포판을 등록하려면 [배포판 목록][distributions list]에 항목을 추가하여
[PR을 제출][submit a PR]한다. 항목에는 다음 내용이 포함되어야 한다.

- 배포판의 메인 페이지 링크
- 배포판 사용 방법을 설명하는 문서 링크
- 질문이 있을 때 연락할 수 있는 담당자의 GitHub 핸들 또는 이메일 주소

[submit a PR]: /docs/contributing/pull-requests/
[distributions list]:
  https://github.com/open-telemetry/opentelemetry.io/tree/main/data/ecosystem/distributions.yaml
