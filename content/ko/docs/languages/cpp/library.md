---
title: 계측 라이브러리 사용하기
linkTitle: 라이브러리
weight: 40
default_lang_commit: 825010e3cfece195ae4dfd019eff080ef8eb6365
---

{{% docs/languages/libraries-intro cpp %}}

## 계측 라이브러리 사용하기 {#using-instrumentation-libraries}

앱을 개발할 때 작업 속도를 높이기 위해 서드파티 라이브러리와 프레임워크를 사용할
수 있다. 이때 오픈텔레메트리(OpenTelemetry)로 앱을 계측한다면, 사용하는 서드파티
라이브러리와 프레임워크에 트레이스, 로그, 메트릭을 수동으로 추가하는 데 시간을
더 들이고 싶지 않을 수 있다.

많은 라이브러리와 프레임워크는 이미 오픈텔레메트리를 지원하거나 오픈텔레메트리
[계측](/docs/concepts/instrumentation/libraries/)을 통해 지원되므로,
옵저버빌리티(Observability) 백엔드로 내보낼 수 있는 텔레메트리(telemetry)를
생성할 수 있다.

서드파티 라이브러리나 프레임워크를 사용하는 앱 또는 서비스를 계측하고 있다면,
다음 지침을 따라 의존성에 대해 자체적으로 계측된 라이브러리와 계측 라이브러리를
사용하는 방법을 알아본다.

## 자체적으로 계측된 라이브러리 사용하기 {#use-natively-instrumented-libraries-1}

라이브러리가 기본적으로 오픈텔레메트리를 지원한다면, 앱에 오픈텔레메트리 SDK를
추가하고 설정하여 해당 라이브러리에서 내보내는 트레이스, 메트릭, 로그를 받을 수
있다.

계측을 위해 라이브러리에 추가 설정이 필요할 수 있다. 자세한 내용은 해당
라이브러리의 문서를 참고한다.

라이브러리가 오픈텔레메트리 지원을 포함하지 않는다면,
[계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용하여
라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

## 설정 {#setup}

계측 라이브러리를 설정하려면
[otel-cpp-contrib](https://github.com/open-telemetry/opentelemetry-cpp-contrib/tree/main/instrumentation)를
참고한다.

## 사용 가능한 패키지 {#available-packages}

사용 가능한 계측 라이브러리의 전체 목록은
[오픈텔레메트리 레지스트리](/ecosystem/registry/?language=cpp&component=instrumentation)에서
확인할 수 있다.

## 다음 단계 {#next-steps}

계측 라이브러리를 설정한 뒤에는 커스텀 텔레메트리 데이터를 수집하기 위해
[추가 계측](/docs/languages/cpp/instrumentation/)을 적용할 수 있다.

하나 이상의 텔레메트리 백엔드로
[텔레메트리 데이터를 내보내기](/docs/languages/cpp/exporters/) 위해 적절한
익스포터를 설정할 수도 있다.
