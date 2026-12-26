---
title: 구성
weight: 20
description: 요구 사항에 맞게 컬렉터를 구성하는 방법 알아보기
default_lang_commit: 71b8637a64e56dee380bca7647bdf7aed07182e8
# prettier-ignore
cSpell:ignore: cfssl cfssljson configtls fluentforward gencert genkey initca oidc pprof prodevent spanevents unredacted upsert zpages
---

<!-- markdownlint-disable link-fragments -->

옵저버빌리티(observability) 요구 사항에 맞게 오픈텔레메트리(OpenTelemetry)
컬렉터(Collector)를 구성할 수 있다. 컬렉터 구성의 동작 방식을 알아보기 전에 다음
내용을 숙지한다.

- 오픈텔레메트리 컬렉터에 해당하는 리포지토리를 이해하기 위한 [데이터 수집
  개념][dcc]
- [최종 사용자를 위한 보안 지침](/docs/security/config-best-practices/)
- [컴포넌트 개발자를 위한 보안 지침](https://github.com/open-telemetry/opentelemetry-collector/blob/main/docs/security-best-practices.md)

## 위치 {#location}

기본적으로 컬렉터 구성은 `/etc/<otel-directory>/config.yaml`에 있다. 여기서
`<otel-directory>`는 사용 중인 컬렉터 버전이나 컬렉터 배포판에 따라 `otelcol`,
`otelcol-contrib` 또는 다른 값이 될 수 있다.

`--config` 옵션을 사용하여 하나 이상의 구성을 제공할 수 있다. 예를 들면 다음과
같다.

```shell
otelcol --config=customconfig.yaml
```

`--config` 플래그는 파일 경로 또는 구성 URI `"<scheme>:<opaque_data>"` 형식의
값을 받는다. 현재 오픈텔레메트리 컬렉터는 `scheme`으로 다음 프로바이더를
지원한다.

- **file** - 파일에서 구성을 읽는다. 예: `file:path/to/config.yaml`
- **env** - 환경 변수에서 구성을 읽는다. 예: `env:MY_CONFIG_IN_AN_ENVVAR`
- **yaml** - YAML 문자열에서 구성을 읽으며, `::`로 하위 경로를 구분한다. 예:
  `yaml:exporters::debug::verbosity: detailed`

<!-- prettier-ignore-start -->
- **http** - HTTP URI에서 구성을 읽는다. 예: `http://www.example.com`
- **https** - HTTPS URI에서 구성을 읽는다. 예:
`https://www.example.com`
<!-- prettier-ignore-end -->

서로 다른 경로에 있는 여러 파일을 사용하여 여러 구성을 제공할 수도 있다. 각
파일은 전체 구성이거나 부분 구성일 수 있으며, 파일끼리 서로의 컴포넌트를 참조할
수 있다. 파일을 병합한 결과가 완전한 구성이 아니면 사용자에게 오류가 표시된다.
필수 컴포넌트가 기본적으로 추가되지 않기 때문이다. 다음과 같이 명령줄에서 여러
파일 경로를 전달한다.

```shell
otelcol --config=file:/path/to/first/file --config=file:/path/to/second/file
```

환경 변수, HTTP URI 또는 YAML 경로를 사용하여 구성을 제공할 수도 있다. 예를 들면
다음과 같다.

```shell
otelcol --config=env:MY_CONFIG_IN_AN_ENVVAR --config=https://server/config.yaml
otelcol --config="yaml:exporters::debug::verbosity: normal"
```

> [!TIP]
>
> YAML 경로에서 중첩된 키를 참조할 때는 점이 포함된 네임스페이스와 혼동하지
> 않도록 반드시 이중 콜론(`::`)을 사용한다. 예:
> `receivers::docker_stats::metrics::container.cpu.utilization::enabled: false`

구성 파일을 검증하려면 `validate` 명령을 사용한다. 예를 들면 다음과 같다.

```shell
otelcol validate --config=customconfig.yaml
```

## 구성의 구조 {#basics}

모든 컬렉터 구성 파일의 구조는 텔레메트리(telemetry) 데이터에 접근하는 네 가지
종류의 파이프라인 컴포넌트로 이루어진다.

- [리시버](#receivers)
  <img width="32" alt="" class="img-initial otel-icon" src="/img/logos/32x32/Receivers.svg">
- [프로세서](#processors)
  <img width="32" alt="" class="img-initial otel-icon" src="/img/logos/32x32/Processors.svg">
- [익스포터](#exporters)
  <img width="32" alt="" class="img-initial otel-icon" src="/img/logos/32x32/Exporters.svg">
- [커넥터](#connectors)
  <img width="32" alt="" class="img-initial otel-icon" src="/img/logos/32x32/Load_Balancer.svg">

각 파이프라인 컴포넌트를 구성한 후에는 구성 파일의 [service](#service) 섹션에
있는 파이프라인을 사용하여 해당 컴포넌트를 활성화해야 한다.

파이프라인 컴포넌트 외에 [확장 기능(extension)](#extensions)도 구성할 수 있다.
확장 기능은 진단 도구와 같이 컬렉터에 추가할 수 있는 기능을 제공한다. 확장
기능은 텔레메트리 데이터에 직접 접근할 필요가 없으며, [service](#service) 섹션을
통해 활성화된다.

<a id="endpoint-0.0.0.0-warning"></a> 다음은 리시버, 프로세서, 익스포터 각각
하나와 세 개의 확장 기능이 있는 컬렉터 구성의 예시다.

> [!WARNING]
>
> 모든 클라이언트가 로컬에 있을 때는 일반적으로 엔드포인트를 `localhost`에
> 바인딩하는 것이 바람직하지만, 이 문서의 예시 구성에서는 편의상 "지정되지
> 않은(unspecified)" 주소인 `0.0.0.0`을 사용한다. 컬렉터의 기본값은
> `localhost`다. 엔드포인트 구성 값으로 둘 중 하나를 선택하는 것에 대한 자세한
> 내용은 [서비스 거부 공격에 대한 보호
> 조치][Safeguards against denial of service attacks]를 참고한다.

[Safeguards against denial of service attacks]:
  https://github.com/open-telemetry/opentelemetry-collector/blob/main/docs/security-best-practices.md#safeguards-against-denial-of-service-attacks

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

exporters:
  otlp_grpc:
    endpoint: otelcol:4317
    sending_queue:
      batch:

extensions:
  health_check:
    endpoint: 0.0.0.0:13133
  pprof:
    endpoint: 0.0.0.0:1777
  zpages:
    endpoint: 0.0.0.0:55679

service:
  extensions: [health_check, pprof, zpages]
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlp_grpc]
    metrics:
      receivers: [otlp]
      exporters: [otlp_grpc]
    logs:
      receivers: [otlp]
      exporters: [otlp_grpc]
```

리시버, 프로세서, 익스포터, 파이프라인은 `otlp` 또는 `otlp/2`와 같이
`type[/name]` 형식을 따르는 컴포넌트 식별자로 정의된다는 점에 유의한다. 식별자가
고유하다면 특정 유형의 컴포넌트를 두 번 이상 정의할 수 있다. 예를 들면 다음과
같다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318
  otlp/2:
    protocols:
      grpc:
        endpoint: 0.0.0.0:55690

exporters:
  otlp_grpc:
    endpoint: otelcol:4317
    sending_queue:
      batch:
  otlp_grpc/2:
    endpoint: otelcol2:4317
    sending_queue:
      batch:

extensions:
  health_check:
    endpoint: 0.0.0.0:13133
  pprof:
    endpoint: 0.0.0.0:1777
  zpages:
    endpoint: 0.0.0.0:55679

service:
  extensions: [health_check, pprof, zpages]
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlp_grpc]
    traces/2:
      receivers: [otlp/2]
      exporters: [otlp_grpc/2]
    metrics:
      receivers: [otlp]
      exporters: [otlp_grpc]
    logs:
      receivers: [otlp]
      exporters: [otlp_grpc]
```

구성에 다른 파일을 포함할 수도 있으며, 이 경우 컬렉터는 파일들을 메모리 내에서
하나의 YAML 구성으로 병합한다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

exporters: ${file:exporters.yaml}

service:
  extensions: []
  pipelines:
    traces:
      receivers: [otlp]
      processors: []
      exporters: [otlp_grpc]
```

이때 `exporters.yaml` 파일은 다음과 같다.

```yaml
otlp_grpc:
  endpoint: otelcol.observability.svc.cluster.local:443
```

메모리 내의 최종 결과는 다음과 같다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

exporters:
  otlp_grpc:
    endpoint: otelcol.observability.svc.cluster.local:443

service:
  extensions: []
  pipelines:
    traces:
      receivers: [otlp]
      processors: []
      exporters: [otlp_grpc]
```

## 리시버 <img width="35" class="img-initial otel-icon" alt="" src="/img/logos/32x32/Receivers.svg"> {#receivers}

리시버는 하나 이상의 소스에서 텔레메트리를 수집한다. 리시버는 풀(pull) 또는
푸시(push) 기반일 수 있으며, 하나 이상의
[데이터 소스](/docs/concepts/signals/)를 지원할 수 있다.

리시버는 `receivers` 섹션에서 구성한다. 많은 리시버가 기본 설정을 제공하므로,
리시버의 이름을 지정하는 것만으로 구성할 수 있다. 리시버를 구성해야 하거나 기본
구성을 변경하려면 이 섹션에서 할 수 있다. 지정한 설정은 기본값이 있는 경우 이를
재정의한다.

> 리시버를 구성한다고 해서 활성화되는 것은 아니다. 리시버는 [service](#service)
> 섹션의 해당 파이프라인에 추가해야 활성화된다.

컬렉터에는 하나 이상의 리시버가 필요하다. 다음은 하나의 구성 파일에 있는 다양한
리시버의 예시다.

```yaml
receivers:
  # 데이터 소스: 로그
  fluentforward:
    endpoint: 0.0.0.0:8006

  # 데이터 소스: 메트릭
  host_metrics:
    scrapers:
      cpu:
      disk:
      filesystem:
      load:
      memory:
      network:
      process:
      processes:
      paging:

  # 데이터 소스: 트레이스
  jaeger:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      thrift_binary:
      thrift_compact:
      thrift_http:

  # 데이터 소스: 트레이스, 메트릭, 로그
  kafka:
    protocol_version: 2.0.0

  # 데이터 소스: 트레이스, 메트릭
  opencensus:

  # 데이터 소스: 트레이스, 메트릭, 로그
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        tls:
          cert_file: cert.pem
          key_file: cert-key.pem
      http:
        endpoint: 0.0.0.0:4318

  # 데이터 소스: 메트릭
  prometheus:
    config:
      scrape_configs:
        - job_name: otel-collector
          scrape_interval: 5s
          static_configs:
            - targets: [localhost:8888]

  # 데이터 소스: 트레이스
  zipkin:
```

> 자세한 리시버 구성은
> [리시버 README](https://github.com/open-telemetry/opentelemetry-collector/blob/main/receiver/README.md)를
> 참고한다.

## 프로세서 <img width="35" class="img-initial otel-icon" alt="" src="/img/logos/32x32/Processors.svg"> {#processors}

프로세서는 리시버가 수집한 데이터를 익스포터로 보내기 전에 수정하거나 변환한다.
데이터 처리는 각 프로세서에 정의된 규칙이나 설정에 따라 이루어지며, 여기에는
텔레메트리의 필터링, 폐기, 이름 변경, 재계산 등의 작업이 포함될 수 있다.
파이프라인에서 프로세서의 순서는 컬렉터가 시그널에 적용하는 처리 작업의 순서를
결정한다.

프로세서는 선택 사항이지만,
[일부는 사용이 권장된다](https://github.com/open-telemetry/opentelemetry-collector/tree/main/processor#recommended-processors).

컬렉터 구성 파일의 `processors` 섹션을 사용하여 프로세서를 구성할 수 있다.
지정한 설정은 기본값이 있는 경우 이를 재정의한다.

> 프로세서를 구성한다고 해서 활성화되는 것은 아니다. 프로세서는
> [service](#service) 섹션의 해당 파이프라인에 추가해야 활성화된다.

다음은 하나의 구성 파일에 있는 여러 기본 프로세서의 예시다. 전체 프로세서 목록은
[opentelemetry-collector-contrib](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor)의
목록과
[opentelemetry-collector](https://github.com/open-telemetry/opentelemetry-collector/tree/main/processor)의
목록을 합쳐서 확인할 수 있다.

```yaml
processors:
  # 데이터 소스: 트레이스
  attributes:
    actions:
      - key: environment
        value: production
        action: insert
      - key: db.statement
        action: delete
      - key: email
        action: hash

  # 데이터 소스: 트레이스, 메트릭, 로그
  filter:
    error_mode: ignore
    traces:
      span:
        - 'attributes["container.name"] == "app_container_1"'
        - 'resource.attributes["host.name"] == "localhost"'
        - 'name == "app_3"'
      spanevent:
        - 'attributes["grpc"] == true'
        - 'IsMatch(name, ".*grpc.*")'
    metrics:
      metric:
        - 'name == "my.metric" and resource.attributes["my_label"] == "abc123"'
        - 'type == METRIC_DATA_TYPE_HISTOGRAM'
      datapoint:
        - 'metric.type == METRIC_DATA_TYPE_SUMMARY'
        - 'resource.attributes["service.name"] == "my_service_name"'
    logs:
      log_record:
        - 'IsMatch(body, ".*password.*")'
        - 'severity_number < SEVERITY_NUMBER_WARN'

  # 데이터 소스: 트레이스, 메트릭, 로그
  memory_limiter:
    check_interval: 5s
    limit_mib: 4000
    spike_limit_mib: 500

  # 데이터 소스: 트레이스
  resource:
    attributes:
      - key: cloud.zone
        value: zone-1
        action: upsert
      - key: k8s.cluster.name
        from_attribute: k8s-cluster
        action: insert
      - key: redundant-attribute
        action: delete

  # 데이터 소스: 트레이스
  probabilistic_sampler:
    hash_seed: 22
    sampling_percentage: 15

  # 데이터 소스: 트레이스
  span:
    name:
      to_attributes:
        rules:
          - ^\/api\/v1\/document\/(?P<documentId>.*)\/update$
      from_attributes: [db.svc, operation]
      separator: '::'
```

> 자세한 프로세서 구성은
> [프로세서 README](https://github.com/open-telemetry/opentelemetry-collector/blob/main/processor/README.md)를
> 참고한다.

## 익스포터 <img width="35" class="img-initial otel-icon" alt="" src="/img/logos/32x32/Exporters.svg"> {#exporters}

익스포터는 하나 이상의 백엔드 또는 목적지로 데이터를 전송한다. 익스포터는 풀
또는 푸시 기반일 수 있으며, 하나 이상의 [데이터 소스](/docs/concepts/signals/)를
지원할 수 있다.

`exporters` 섹션 내의 각 키는 익스포터 인스턴스를 정의한다. 키는 `type/name`
형식을 따르며, 여기서 `type`은 익스포터 유형(예: `otlp`, `kafka`,
`prometheus`)을 지정하고, `name`(선택 사항)은 동일한 유형의 여러 인스턴스에
고유한 이름을 부여하기 위해 덧붙일 수 있다.

대부분의 익스포터는 최소한 목적지를 지정하는 구성이 필요하며, 인증 토큰이나 TLS
인증서 같은 보안 설정도 필요하다. 지정한 설정은 기본값이 있는 경우 이를
재정의한다.

> 익스포터를 구성한다고 해서 활성화되는 것은 아니다. 익스포터는
> [service](#service) 섹션의 해당 파이프라인에 추가해야 활성화된다.

컬렉터에는 하나 이상의 익스포터가 필요하다. 다음은 하나의 구성 파일에 있는
다양한 익스포터의 예시다.

```yaml
exporters:
  # 데이터 소스: 트레이스, 메트릭, 로그
  file:
    path: ./filename.json

  # 데이터 소스: 트레이스
  otlp_grpc/jaeger:
    endpoint: jaeger-server:4317
    tls:
      cert_file: cert.pem
      key_file: cert-key.pem

  # 데이터 소스: 트레이스, 메트릭, 로그
  kafka:
    protocol_version: 2.0.0

  # 데이터 소스: 트레이스, 메트릭, 로그
  # 참고: v0.86.0 이전 버전에서는 `debug` 대신 `logging`을 사용한다
  debug:
    verbosity: detailed

  # 데이터 소스: 트레이스, 메트릭
  opencensus:
    endpoint: otelcol2:55678

  # 데이터 소스: 트레이스, 메트릭, 로그
  otlp_grpc:
    endpoint: otelcol2:4317
    tls:
      cert_file: cert.pem
      key_file: cert-key.pem

  # 데이터 소스: 트레이스, 메트릭
  otlp_http:
    endpoint: https://otlp.example.com:4318

  # 데이터 소스: 메트릭
  prometheus:
    endpoint: 0.0.0.0:8889
    namespace: default

  # 데이터 소스: 메트릭
  prometheus_remote_write:
    endpoint: http://prometheus.example.com:9411/api/prom/push
    # 공식 프로메테우스(Prometheus)를 도커로 실행하여 사용하는 경우
    # endpoint: 'http://prometheus:9090/api/v1/write', 다음을 추가한다:
    # tls:
    #   insecure: true

  # 데이터 소스: 트레이스
  zipkin:
    endpoint: http://zipkin.example.com:9411/api/v2/spans
```

일부 익스포터는 [인증서 설정](#setting-up-certificates)에 설명된 대로 보안
연결을 설정하기 위해 x.509 인증서가 필요하다는 점에 유의한다.

> 익스포터 구성에 대한 자세한 내용은
> [익스포터 README.md](https://github.com/open-telemetry/opentelemetry-collector/blob/main/exporter/README.md)를
> 참고한다.

## 커넥터 <img width="32" class="img-initial otel-icon" alt="" src="/img/logos/32x32/Load_Balancer.svg"> {#connectors}

커넥터는 두 파이프라인을 연결하며, 익스포터와 리시버의 역할을 모두 수행한다.
커넥터는 한 파이프라인의 끝에서 익스포터로서 데이터를 소비하고, 다른
파이프라인의 시작 부분에서 리시버로서 데이터를 내보낸다. 소비하는 데이터와
내보내는 데이터는 같은 유형일 수도 있고 서로 다른 데이터 유형일 수도 있다.
커넥터를 사용하여 소비한 데이터를 요약하거나, 복제하거나, 라우팅할 수 있다.

컬렉터 구성 파일의 `connectors` 섹션을 사용하여 하나 이상의 커넥터를 구성할 수
있다. 기본적으로는 커넥터가 구성되어 있지 않다. 각 커넥터 유형은 하나 이상의
데이터 유형 쌍에서 동작하도록 설계되었으며, 그에 맞는 파이프라인을 연결하는 데만
사용할 수 있다.

> 커넥터를 구성한다고 해서 활성화되는 것은 아니다. 커넥터는 [service](#service)
> 섹션의 파이프라인을 통해 활성화된다.

예를 들어 트레이스에서 특정 스팬 이벤트의 개수를 세는 메트릭이 필요할 수 있다.
프로세서는 파이프라인 내에서 데이터를 수정하거나 필터링할 수 있지만, 해당
파이프라인의 트레이스를 다른 파이프라인의 메트릭으로 내보낼 수는 없다. 커넥터는
트레이스를 소비하여 별도의 메트릭 파이프라인에 사용할 메트릭을 생성할 수 있다.

다음 예시에서는 `count` 커넥터를 사용하여 `my.prod.event.count`라는 이름의
메트릭을 생성한다. 이 커넥터는 `env` 속성이 `prod`**이거나** 이름이
`prodevent`인 스팬 이벤트의 개수를 센다. 조건은 OR로 결합되므로, 이벤트가 조건
중 하나만 일치해도 집계된다. 이 조건은 트레이싱 백엔드로 보낼 트레이스를
필터링하는 것이 아니라 집계할 이벤트를 선택한다.

`pipelines` 섹션에서 `count`는 트레이스에 대해서는 익스포터로, 메트릭에 대해서는
리시버로 동작한다. 트레이스 파이프라인은 데이터를 `count`로 보내고, 메트릭
파이프라인은 집계 결과를 `bar`로 보낸다. 이 예시는 원본 트레이스를 트레이싱
백엔드로 내보내지 않는다. 원본 트레이스도 유지하려면 트레이스 파이프라인의
`exporters` 목록에 트레이스 익스포터를 추가한다.

```yaml
receivers:
  foo:

exporters:
  bar:

connectors:
  count:
    spanevents:
      my.prod.event.count:
        description: The number of span events matching either condition.
        conditions:
          - 'attributes["env"] == "prod"'
          - 'name == "prodevent"'

service:
  pipelines:
    traces:
      receivers: [foo]
      exporters: [count]
    metrics:
      receivers: [count]
      exporters: [bar]
```

> 자세한 커넥터 구성은
> [커넥터 README](https://github.com/open-telemetry/opentelemetry-collector/blob/main/connector/README.md)를
> 참고한다.

## 확장 기능 <img width="32" class="img-initial otel-icon" alt="" src="/img/logos/32x32/Extensions.svg"> {#extensions}

확장 기능은 텔레메트리 데이터 처리와 직접 관련되지 않은 작업을 수행할 수 있도록
컬렉터의 기능을 확장하는 선택적 컴포넌트다. 예를 들어 컬렉터 상태 모니터링,
서비스 디스커버리, 데이터 전달 등을 위한 확장 기능을 추가할 수 있다.

컬렉터 구성 파일의 `extensions` 섹션을 통해 확장 기능을 구성할 수 있다. 대부분의
확장 기능은 기본 설정을 제공하므로, 확장 기능의 이름을 지정하는 것만으로 구성할
수 있다. 지정한 설정은 기본값이 있는 경우 이를 재정의한다.

> 확장 기능을 구성한다고 해서 활성화되는 것은 아니다. 확장 기능은
> [service](#service) 섹션 내에서 활성화된다.

기본적으로는 확장 기능이 구성되어 있지 않다. 다음은 하나의 파일에 구성된 여러
확장 기능의 예시다.

```yaml
extensions:
  health_check:
    endpoint: 0.0.0.0:13133
  pprof:
    endpoint: 0.0.0.0:1777
  zpages:
    endpoint: 0.0.0.0:55679
```

> 자세한 확장 기능 구성은
> [확장 기능 README](https://github.com/open-telemetry/opentelemetry-collector/blob/main/extension/README.md)를
> 참고한다.

## service 섹션 {#service}

`service` 섹션은 receivers, processors, exporters, extensions 섹션에 있는 구성을
바탕으로 컬렉터에서 어떤 컴포넌트를 활성화할지 구성하는 데 사용된다. 컴포넌트가
구성되어 있더라도 `service` 섹션 내에 정의되어 있지 않으면 활성화되지 않는다.

service 섹션은 다음 세 가지 하위 섹션으로 구성된다.

- 확장 기능
- 파이프라인
- 텔레메트리

### 확장 기능 {#service-extensions}

`extensions` 하위 섹션은 활성화하려는 확장 기능의 목록으로 구성된다. 예를 들면
다음과 같다.

```yaml
service:
  extensions: [health_check, pprof, zpages]
```

### 파이프라인 {#pipelines}

`pipelines` 하위 섹션은 파이프라인을 구성하는 곳이며, 파이프라인은 다음 유형일
수 있다.

- `traces`는 트레이스 데이터를 수집하고 처리한다.
- `metrics`는 메트릭 데이터를 수집하고 처리한다.
- `logs`는 로그 데이터를 수집하고 처리한다.

파이프라인은 리시버, 프로세서, 익스포터의 집합으로 구성된다. 리시버, 프로세서
또는 익스포터를 파이프라인에 포함하기 전에 해당하는 섹션에 그 구성을 정의해야
한다.

동일한 리시버, 프로세서 또는 익스포터를 둘 이상의 파이프라인에서 사용할 수 있다.
프로세서가 여러 파이프라인에서 참조되는 경우, 각 파이프라인은 별도의 프로세서
인스턴스를 갖는다.

다음은 파이프라인 구성의 예시다. 프로세서의 순서에 따라 데이터가 처리되는 순서가
결정된다는 점에 유의한다.

```yaml
service:
  pipelines:
    metrics:
      receivers: [opencensus, prometheus]
      exporters: [opencensus, prometheus]
    traces:
      receivers: [opencensus, jaeger]
      processors: [memory_limiter]
      exporters: [opencensus, zipkin]
```

컴포넌트와 마찬가지로 `type[/name]` 구문을 사용하여 특정 유형의 파이프라인을
추가로 생성할 수 있다. 다음은 앞의 구성을 확장한 예시다.

```yaml
service:
  pipelines:
    # ...
    traces:
      # ...
    traces/2:
      receivers: [opencensus]
      exporters: [zipkin]
```

### 텔레메트리 {#telemetry}

`telemetry` 구성 섹션에서는 컬렉터 자체에 대한 옵저버빌리티를 설정할 수 있다. 이
섹션은 `logs`와 `metrics` 두 개의 하위 섹션으로 구성된다. 이러한 시그널을
구성하는 방법은
[컬렉터에서 내부 텔레메트리 활성화](/docs/collector/internal-telemetry#activate-internal-telemetry-in-the-collector)를
참고한다.

## 기타 정보 {#other-information}

### 환경 변수 {#environment-variables}

컬렉터 구성에서는 환경 변수의 사용과 치환(expansion)을 지원한다. 예를 들어
`DB_KEY` 및 `OPERATION` 환경 변수에 저장된 값을 사용하려면 다음과 같이 작성할 수
있다.

```yaml
processors:
  attributes/example:
    actions:
      - key: ${env:DB_KEY}
        action: ${env:OPERATION}
```

bash 구문을 사용하여 환경 변수에 기본값을 전달할 수 있다.
`${env:DB_KEY:-some-default-var}`

```yaml
processors:
  attributes/example:
    actions:
      - key: ${env:DB_KEY:-mydefault}
        action: ${env:OPERATION:-}
```

리터럴 `$`를 나타내려면 `$$`를 사용한다. 예를 들어 `$DataVisualization`은 다음과
같이 표현한다.

```yaml
exporters:
  prometheus:
    endpoint: prometheus:8889
    namespace: $$DataVisualization
```

### 프록시 지원 {#proxy-support}

[`net/http`](https://pkg.go.dev/net/http) 패키지를 사용하는 익스포터는 다음
프록시 환경 변수를 따른다.

- `HTTP_PROXY`: HTTP 프록시의 주소
- `HTTPS_PROXY`: HTTPS 프록시의 주소
- `NO_PROXY`: 프록시를 사용하지 않아야 하는 주소

컬렉터 시작 시점에 설정되어 있으면, 익스포터는 프로토콜과 관계없이 이 환경
변수에 정의된 대로 트래픽을 프록시로 보내거나 프록시를 우회한다.

### 인증 {#authentication}

HTTP 또는 gRPC 포트를 노출하는 대부분의 리시버는 컬렉터의 인증 메커니즘을
사용하여 보호할 수 있다. 마찬가지로 HTTP 또는 gRPC 클라이언트를 사용하는
대부분의 익스포터는 나가는 요청에 인증을 추가할 수 있다.

컬렉터의 인증 메커니즘은 확장 기능 메커니즘을 사용하므로, 사용자 정의
인증기(authenticator)를 컬렉터 배포판에 연결할 수 있다. 각 인증 확장 기능은 다음
두 가지 용도로 사용할 수 있다.

- 익스포터의 클라이언트 인증기로서, 나가는 요청에 인증 데이터 추가
- 리시버의 서버 인증기로서, 들어오는 연결 인증

알려진 인증기 목록은
[레지스트리](/ecosystem/registry/?s=authenticator&component=extension)를
참고한다. 사용자 정의 인증기를 개발하려면
[인증기 확장 기능 빌드하기](/docs/collector/extend/custom-component/extension/authenticator)를
참고한다.

컬렉터의 리시버에 서버 인증기를 추가하려면 다음 단계를 따른다.

1. `.extensions` 아래에 인증기 확장 기능과 해당 구성을 추가한다.
2. 컬렉터가 인증기를 로드하도록 `.services.extensions`에 인증기에 대한 참조를
   추가한다.
3. `.receivers.<your-receiver>.<http-or-grpc-config>.auth` 아래에 인증기에 대한
   참조를 추가한다.

다음 예시는 리시버 측에서 OIDC 인증기를 사용하므로, 에이전트로 동작하는
오픈텔레메트리 컬렉터로부터 데이터를 받는 원격 컬렉터에 적합하다.

```yaml
extensions:
  oidc:
    issuer_url: http://localhost:8080/auth/realms/opentelemetry
    audience: collector

receivers:
  otlp/auth:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        auth:
          authenticator: oidc

processors:

exporters:
  # 참고: v0.86.0 이전 버전에서는 `debug` 대신 `logging`을 사용한다.
  debug:

service:
  extensions:
    - oidc
  pipelines:
    traces:
      receivers:
        - otlp/auth
      processors: []
      exporters:
        - debug
```

다음은 에이전트 측에서 OTLP 익스포터가 OIDC 토큰을 획득하여 원격 컬렉터에 대한
모든 RPC에 추가하도록 하는 예시다.

```yaml
extensions:
  oauth2client:
    client_id: agent
    client_secret: some-secret
    token_url: http://localhost:8080/auth/realms/opentelemetry/protocol/openid-connect/token

receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

processors:

exporters:
  otlp_grpc/auth:
    endpoint: remote-collector:4317
    auth:
      authenticator: oauth2client

service:
  extensions:
    - oauth2client
  pipelines:
    traces:
      receivers:
        - otlp
      processors: []
      exporters:
        - otlp_grpc/auth
```

### 인증서 구성 {#setting-up-certificates}

프로덕션 환경에서는 보안 통신을 위해 TLS 인증서를 사용하거나 상호 인증을 위해
mTLS를 사용한다. 이 예시와 같이 자체 서명된 인증서를 생성하려면 다음 단계를
따른다. 프로덕션용 인증서는 현재 사용 중인 인증서 프로비저닝 절차를 통해
확보하는 것이 좋을 수 있다.

[`cfssl`](https://github.com/cloudflare/cfssl)을 설치하고 다음 `csr.json` 파일을
생성한다.

```json
{
  "hosts": ["localhost", "127.0.0.1"],
  "key": {
    "algo": "rsa",
    "size": 2048
  },
  "names": [
    {
      "O": "OpenTelemetry Example"
    }
  ]
}
```

이어서 다음 명령을 실행한다.

```sh
cfssl genkey -initca csr.json | cfssljson -bare ca
cfssl gencert -ca ca.pem -ca-key ca-key.pem csr.json | cfssljson -bare cert
```

이렇게 하면 두 개의 인증서가 생성된다.

- `ca.pem`에 있는 "OpenTelemetry Example" 인증 기관(CA)과 `ca-key.pem`에 있는
  관련 키
- OpenTelemetry Example CA가 서명한, `cert.pem`에 있는 클라이언트 인증서와
  `cert-key.pem`에 있는 관련 키

#### 컬렉터에서 인증서 사용하기 {#using-certificates-in-the-collector}

인증서가 준비되면 이를 사용하도록 컬렉터를 구성한다.

##### 리시버의 TLS 구성(서버 측) {#tls-configuration-for-receivers-server-side}

들어오는 연결을 암호화하도록 리시버에 TLS를 구성한다. `cert_file`과 `key_file`을
사용하여 서버 인증서를 지정한다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        tls:
          cert_file: /path/to/cert.pem
          key_file: /path/to/cert-key.pem
      http:
        endpoint: 0.0.0.0:4318
        tls:
          cert_file: /path/to/cert.pem
          key_file: /path/to/cert-key.pem
```

##### 익스포터의 TLS 구성(클라이언트 측) {#tls-configuration-for-exporters-client-side}

나가는 연결을 암호화하도록 익스포터에 TLS를 구성한다. `ca_file`을 사용하여
서버의 인증서를 검증한다.

```yaml
exporters:
  otlp_grpc:
    endpoint: otelcol2:4317
    tls:
      ca_file: /path/to/ca.pem
```

서버에 클라이언트 인증서도 제시해야 하는 경우 다음과 같이 구성한다.

```yaml
exporters:
  otlp_grpc:
    endpoint: otelcol2:4317
    tls:
      ca_file: /path/to/ca.pem
      cert_file: /path/to/cert.pem
      key_file: /path/to/cert-key.pem
```

##### mTLS 구성(상호 TLS) {#mtls-configuration-mutual-tls}

mTLS에서는 리시버와 익스포터가 서로의 인증서를 검증한다. 리시버에는 클라이언트
인증서를 검증하기 위해 `client_ca_file`을 추가한다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        tls:
          cert_file: /path/to/server-cert.pem
          key_file: /path/to/server-key.pem
          client_ca_file: /path/to/ca.pem
```

익스포터에는 서버를 검증하기 위한 CA와 클라이언트 인증서를 모두 제공한다.

```yaml
exporters:
  otlp_grpc:
    endpoint: remote-collector:4317
    tls:
      ca_file: /path/to/ca.pem
      cert_file: /path/to/client-cert.pem
      key_file: /path/to/client-key.pem
```

##### 공통 TLS 설정 {#common-tls-settings}

TLS 구성에 다음 설정을 사용할 수 있다.

| 설정                   | 설명                                               |
| ---------------------- | -------------------------------------------------- |
| `ca_file`              | 피어 인증서를 검증하기 위한 CA 인증서의 경로       |
| `cert_file`            | TLS 인증서의 경로                                  |
| `key_file`             | TLS 개인 키의 경로                                 |
| `client_ca_file`       | 클라이언트 인증서를 검증하기 위한 CA 인증서의 경로 |
| `insecure`             | TLS 검증 비활성화(프로덕션에는 권장하지 않음)      |
| `insecure_skip_verify` | 서버 인증서 검증 건너뛰기(권장하지 않음)           |
| `min_version`          | 최소 TLS 버전(예: `1.2` 또는 `1.3`)                |
| `max_version`          | 최대 TLS 버전                                      |
| `reload_interval`      | 인증서를 다시 로드하기까지의 시간                  |

<!-- prettier-ignore-start -->
<!-- markdownlint-disable MD034 -->
> TLS 구성 옵션에 대한 자세한 내용은
> [configtls 문서](https://github.com/open-telemetry/opentelemetry-collector/blob/v{{% param vers %}}/config/configtls/README.md)를 참고한다.
<!-- markdownlint-enable MD034 -->
<!-- prettier-ignore-end -->

[dcc]: /docs/concepts/components/#collector

## 설정 재정의 {#override-settings}

`--set` 옵션을 사용하여 컬렉터 설정을 재정의할 수 있다. 이 방법으로 정의한
설정은 모든 `--config` 소스가 해석되고 병합된 후 최종 구성에 병합된다.

다음 예시는 중첩된 섹션 내의 설정을 재정의하는 방법을 보여준다.

### 단순 속성 {#simple-property}

`--set` 옵션은 항상 하나의 키/값 쌍을 받으며, `--set key=value`와 같이 사용한다.
이에 해당하는 YAML은 다음과 같다.

```yaml
key: value
```

### 복잡한 중첩 키 {#complex-nested-keys}

중첩된 맵 값을 참조하려면 쌍의 이름에서 콜론 두 개(`::`)를 키 구분자로 사용한다.
예를 들어 `--set outer::inner=value`는 다음과 같이 변환된다.

```yaml
outer:
  inner: value
```

### 여러 값 {#multiple-values}

여러 값을 설정하려면 --set 플래그를 여러 번 지정한다. 따라서
`--set a=b --set c=d`는 다음과 같이 된다.

```yaml
a: b
c: d
```

### 배열 값 {#array-values}

배열은 값을 `[]`로 묶어 표현할 수 있다. 예를 들어 `--set "key=[a, b, c]"`는
다음과 같이 변환된다.

```yaml
key:
  - a
  - b
  - c
```

더 복잡한 데이터 구조를 표현해야 한다면 YAML을 사용하는 것을 적극 권장한다.

> [!CAUTION]
>
> `--set` 옵션에는 다음과 같은 제한 사항이 있다.
>
> 1. 점 `.`이 포함된 키의 설정을 지원하지 않는다.
> 2. 등호 `=`가 포함된 키의 설정을 지원하지 않는다.
> 3. 속성의 값 부분에서 구성 키 구분자는 "::"이다. 예를 들어
>    `--set "name={a::b: c}"`는 `--set name::a::b=c`와 같다.

## 다른 구성 프로바이더 포함하기 {#embedding-other-configuration-providers}

다음과 같이 하나의 구성 프로바이더가 다른 구성 프로바이더를 참조할 수 있다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:

exporters: ${file:otlp-exporter.yaml}

service:
  extensions: []
  pipelines:
    traces:
      receivers: [otlp]
      processors: []
      exporters: [otlp_grpc]
```

## 배포판에서 사용할 수 있는 컴포넌트를 확인하는 방법 {#how-to-check-components-available-in-a-distribution}

하위 명령 build-info를 사용한다. 다음은 예시다.

```bash
otelcol components
```

출력 예시:

```yaml
buildinfo:
  command: otelcol
  description: OpenTelemetry Collector
  version: 0.143.0
receivers:
  - otlp
processors:
  - memory_limiter
exporters:
  - otlp_grpc
  - otlp_http
  - debug
extensions:
  - zpages
```

## 최종 구성을 확인하는 방법 {#how-to-examine-the-final-configuration}

> [!CAUTION]
>
> 이 명령은 실험적 기능이다. 동작이 예고 없이 변경될 수 있다.

기본 모드(`--mode=redacted`)와 `--feature-gates=otelcol.printInitialConfig`로
`print-config`를 사용한다.

```bash
otelcol print-config --config=file:examples/local/otel-config.yaml
```

기본적으로 구성이 유효한 경우에만 출력되며, 민감한 정보는 가려진다는 점에
유의한다. 유효하지 않을 수 있는 구성을 출력하려면 `--validate=false`를 사용한다.

### 민감한 필드를 확인하는 방법 {#how-to-view-sensitive-fields}

`--mode=unredacted` 및 `--feature-gates=otelcol.printInitialConfig`와 함께
`print-config`를 사용한다.

```bash
otelcol print-config --mode=unredacted --config=file:examples/local/otel-config.yaml
```

### 최종 구성을 JSON 형식으로 출력하는 방법 {#how-to-print-the-final-configuration-in-json-format}

> [!CAUTION]
>
> 이 명령은 실험적 기능이다. 동작이 예고 없이 변경될 수 있다.

`--format=json` 및 `--feature-gates=otelcol.printInitialConfig`와 함께
`print-config`를 사용한다. JSON 형식은 불안정한 것으로 간주된다는 점에 유의한다.

```bash
otelcol print-config --format=json --config=file:examples/local/otel-config.yaml
```
