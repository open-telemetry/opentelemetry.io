---
title: 벤치마크
description: >-
  초당 10,000건의 로그, 메트릭, 트레이스 부하에서 컬렉터의 CPU 및 메모리 사용량
weight: 99
default_lang_commit: 71b8637a64e56dee380bca7647bdf7aed07182e8
params:
  otel-benchmarks:
    data_url: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/data.js
---

오픈텔레메트리(OpenTelemetry) 컬렉터(Collector)는
[opentelemetry-collector-contrib][] 리포지토리에 커밋이 추가될 때마다 부하
테스트를 실행한다. 이 부하 테스트는 테스트별로 다양한 구성 옵션을 적용해 컬렉터
바이너리를 실행하고, 컬렉터를 통해 트래픽을 전송한다. 테스트 환경에 대한 자세한
내용은 [Testbed][]를 참고한다.

이 페이지에서는 벤치마크 [데이터][data]의 일부를 차트로 보여준다. 전체
대시보드는 [컬렉터 벤치마크][Collector Benchmarks]를 참고한다.

> [!TIP]
>
> 아래 차트에서 데이터 포인트 위에 마우스를 올리면 값과 커밋을 확인할 수 있고,
> 클릭하면 해당 커밋의 링크를 확인할 수 있다.

{{< benchmarks data_url="param:otel-benchmarks.data_url" filter="10kDPS,10kSPS" group_separator="/" series_separator=" - " >}}

<!-- prettier-ignore-start -->
[Collector Benchmarks]: https://open-telemetry.github.io/opentelemetry-collector-contrib/benchmarks/loadtests/
[opentelemetry-collector-contrib]: https://github.com/open-telemetry/opentelemetry-collector-contrib/
[data]: <{{% _param otel-benchmarks.data_url %}}>
[Testbed]: https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/testbed#opentelemetry-collector-testbed
<!-- prettier-ignore-end -->
