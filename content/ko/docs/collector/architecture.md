---
title: 아키텍처
weight: 28
default_lang_commit: 32065a26d9008125234f32fc1190dcad7f296c60
cSpell:ignore: fanoutconsumer probabilisticsampler zpages
---

오픈텔레메트리(OpenTelemetry) 컬렉터(Collector)는 텔레메트리(telemetry) 데이터를
수신하고 처리한 뒤, 옵저버빌리티(observability) 백엔드 등 여러 대상으로 내보낼
수 있는 실행 파일이다.

컬렉터는 텔레메트리 데이터를 송수신하기 위한 여러 인기 오픈소스 프로토콜을
지원하며, 새 프로토콜을 추가할 수 있는 확장 가능한 아키텍처를 제공한다.

데이터 수신, 처리, 내보내기는 [파이프라인](#pipelines)을 통해 수행된다. 컬렉터에
하나 이상의 파이프라인을 구성할 수 있다.

각 파이프라인에는 다음 요소가 포함된다:

- 데이터를 수집하는 [리시버](#receivers) 집합
- 리시버로부터 데이터를 받아 처리하는 일련의 선택적 [프로세서](#processors)
- 프로세서로부터 데이터를 받아 컬렉터 외부로 전송하는 [익스포터](#exporters)
  집합

동일한 리시버를 여러 파이프라인에 포함할 수 있고, 여러 파이프라인이 동일한
익스포터를 포함할 수도 있다.

## 파이프라인 {#pipelines}

파이프라인은 컬렉터 내에서 데이터가 수신부터 처리(또는 수정)를 거쳐 최종적으로
내보내기까지 따라가는 경로를 정의한다.

파이프라인은 트레이스, 메트릭, 로그 이 세 가지 텔레메트리 데이터 유형을 다룰 수
있다. 데이터 유형은 구성으로 정의되는 파이프라인의 속성이다. 파이프라인에
사용되는 리시버, 프로세서, 익스포터는 해당 데이터 유형을 지원해야 하며, 그렇지
않으면 구성을 로드할 때 `pipeline.ErrSignalNotSupported` 예외가 보고된다.

다음 다이어그램은 일반적인 파이프라인을 나타낸다:

```mermaid
---
title: 파이프라인
---
flowchart LR
  R1(리시버 1) --> P1[프로세서 1]
  R2(리시버 2) --> P1
  RM(...) ~~~ P1
  RN(리시버 N) --> P1
  P1 --> P2[프로세서 2]
  P2 --> PM[...]
  PM --> PN[프로세서 N]
  PN --> FO((팬아웃))
  FO --> E1[[익스포터 1]]
  FO --> E2[[익스포터 2]]
  FO ~~~ EM[[...]]
  FO --> EN[[익스포터 N]]
```

파이프라인에는 하나 이상의 리시버가 있을 수 있다. 모든 리시버의 데이터는 첫 번째
프로세서로 전달되고, 이 프로세서가 데이터를 처리한 뒤 다음 프로세서로 전달한다.
샘플링이나 필터링을 수행하는 프로세서는 데이터를 폐기할 수도 있다. 이 과정은
파이프라인의 마지막 프로세서가 데이터를 익스포터로 전달할 때까지 이어진다. 각
익스포터는 각 데이터 요소의 복사본을 받는다. 마지막 프로세서는
`fanoutconsumer`를 사용해 여러 익스포터로 데이터를 전송한다.

파이프라인은 구성의 파이프라인 정의를 바탕으로 컬렉터 시작 시점에 만들어진다.

파이프라인 구성은 일반적으로 다음과 같다:

```yaml
service:
  pipelines: # 파이프라인마다 하나씩, 여러 하위 섹션을 포함할 수 있는 섹션
    traces: # 파이프라인 유형
      receivers: [otlp, zipkin]
      processors: [memory_limiter]
      exporters: [otlp, zipkin]
```

위 예시는 두 개의 리시버, 한 개의 프로세서, 두 개의 익스포터를 가진 트레이스
유형의 텔레메트리 데이터용 파이프라인을 정의한다.

### 리시버 {#receivers}

리시버는 일반적으로 네트워크 포트를 수신 대기하며 텔레메트리 데이터를 받는다.
스크레이퍼처럼 능동적으로 데이터를 가져올 수도 있다. 보통 하나의 리시버가 수신한
데이터를 하나의 파이프라인으로 보내도록 구성하지만, 동일한 리시버가 같은
데이터를 여러 파이프라인으로 보내도록 구성할 수도 있다. 이는 여러 파이프라인의
`receivers` 키에 동일한 리시버를 나열해 구현한다:

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: localhost:4317

service:
  pipelines:
    traces: # “traces” 유형 파이프라인
      receivers: [otlp]
      processors: [memory_limiter]
      exporters: [otlp]
    traces/2: # 또 다른 “traces” 유형 파이프라인
      receivers: [otlp]
      processors: [transform]
      exporters: [otlp]
```

위 예시에서 `otlp` 리시버는 동일한 데이터를 `traces` 파이프라인과 `traces/2`
파이프라인으로 전송한다.

> 구성은 `type[/name]` 형태의 복합 키 이름을 사용한다.

컬렉터가 이 구성을 로드하면 결과는 다음 다이어그램과 같다(간략화를 위해 일부
프로세서와 익스포터는 생략):

```mermaid
flowchart LR
  R1("`#quot;opentelemetry-collector#quot; 리시버`") --> FO((팬아웃))
  FO -->|파이프라인 'traces'| P1["`#quot;memory_limiter#quot; 프로세서`"]
  FO -->|파이프라인 'traces/2'| P2["`#quot;transform#quot; 프로세서`"]
  P1 ~~~ M1[...]
  P2 ~~~ M2[...]
```

> [!WARNING]
>
> 동일한 리시버가 둘 이상의 파이프라인에서 참조되면, 컬렉터는 런타임에 리시버
> 인스턴스를 하나만 생성하고 데이터를 팬아웃(fan-out) 컨슈머로 보낸다. 팬아웃
> 컨슈머는 다시 각 파이프라인의 첫 번째 프로세서로 데이터를 보낸다. 리시버에서
> 팬아웃 컨슈머를 거쳐 프로세서로 데이터가 전파되는 과정은 동기 함수 호출로
> 완료된다. 따라서 한 프로세서가 호출을 차단하면 이 리시버에 연결된 다른
> 파이프라인들도 동일한 데이터를 받지 못하게 되며, 리시버 자체도 새로 수신한
> 데이터의 처리 및 전달을 멈춘다.

### 익스포터 {#exporters}

익스포터는 일반적으로 받은 데이터를 네트워크상의 목적지로 전달하지만, 다른
곳으로 보낼 수도 있다. 예를 들어 `debug` 익스포터는 텔레메트리 데이터를 로깅
목적지에 기록한다.

구성에서는 같은 파이프라인 내에서도 동일한 유형의 익스포터를 여러 개 둘 수 있다.
예를 들어 서로 다른 OTLP 엔드포인트로 전송하는 `otlp` 익스포터 두 개를 정의할 수
있다:

```yaml
exporters:
  otlp/1:
    endpoint: example.com:4317
  otlp/2:
    endpoint: localhost:14317
```

익스포터는 보통 하나의 파이프라인에서 데이터를 받지만, 여러 파이프라인이 동일한
익스포터로 데이터를 보내도록 구성할 수 있다:

```yaml
exporters:
  otlp:
    protocols:
      grpc:
        endpoint: localhost:14250

service:
  pipelines:
    traces: # “traces” 유형 파이프라인
      receivers: [zipkin]
      processors: [memory_limiter]
      exporters: [otlp]
    traces/2: # 또 다른 “traces” 유형 파이프라인
      receivers: [otlp]
      processors: [transform]
      exporters: [otlp]
```

위 예시에서 `otlp` 익스포터는 `traces` 파이프라인과 `traces/2`
파이프라인으로부터 데이터를 받는다. 컬렉터가 이 구성을 로드하면 결과는 다음
다이어그램과 같다(간략화를 위해 일부 프로세서와 리시버는 생략):

```mermaid
flowchart LR
  M1[...] ~~~ P1["`#quot;memory_limiter#quot; 프로세서`"]
  M2[...] ~~~ P2["`#quot;transform#quot; 프로세서`"]
  P1 -->|파이프라인 'traces'|E1[["`#quot;otlp#quot; 익스포터`"]]
  P2 -->|파이프라인 'traces/2'|E1
```

### 프로세서 {#processors}

파이프라인에는 순차적으로 연결된 프로세서를 둘 수 있다. 첫 번째 프로세서는
파이프라인에 구성된 하나 이상의 리시버로부터 데이터를 받고, 마지막 프로세서는
파이프라인에 구성된 하나 이상의 익스포터로 데이터를 보낸다. 첫 번째와 마지막
사이의 모든 프로세서는 직전 프로세서 하나에서만 데이터를 받고, 직후 프로세서
하나로만 데이터를 전달한다.

프로세서는 스팬에서 속성을 추가하거나 제거하는 등 전달 전에 데이터를 변환할 수
있다. 또한 전달하지 않기로 결정해 데이터를 폐기할 수도 있다(예:
`probabilisticsampler` 프로세서). 또는 새 데이터를 생성할 수도 있다.

동일한 프로세서 이름을 여러 파이프라인의 `processors` 키에서 참조할 수 있다. 이
경우 각 프로세서에 동일한 구성이 사용되지만, 각 파이프라인은 항상 자체 프로세서
인스턴스를 가진다. 각 프로세서는 고유한 상태를 가지며 파이프라인 간에 절대
공유되지 않는다. 예를 들어 `transform` 프로세서가 여러 파이프라인에서 사용되는
경우 각 파이프라인은 자체 transform 프로세서를 가지지만, 구성에서 동일한 키를
참조한다면 각 transform 프로세서는 정확히 같은 방식으로 구성된다. 다음 구성을
참고한다:

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(resource.attributes["namespace"],
        resource.attributes["k8s.namespace.name"])
      - delete_key(resource.attributes, "k8s.namespace.name")

service:
  pipelines:
    traces: # “traces” 유형 파이프라인
      receivers: [zipkin]
      processors: [transform]
      exporters: [otlp]
    traces/2: # 또 다른 “traces” 유형 파이프라인
      receivers: [otlp]
      processors: [transform]
      exporters: [otlp]
```

컬렉터가 이 구성을 로드하면 결과는 다음 다이어그램과 같다:

```mermaid
---
title: 파이프라인 "traces"
---
flowchart LR
  R1("`zipkin 리시버`") --> P1["`#quot;transform#quot; 프로세서`"]
  P1 --> E1[["`#quot;otlp#quot; 익스포터`"]]
```

```mermaid
---
title: 파이프라인 "traces/2"
---
flowchart LR
  R1("`otlp 리시버`") --> P1["`#quot;transform#quot; 프로세서`"]
  P1 --> E1[["`#quot;otlp#quot; 익스포터`"]]
```

각 `transform` 프로세서는 `send_batch_size`가 `10000`으로 동일하게 구성되어
있더라도 독립적인 인스턴스라는 점에 유의한다.

> 단일 파이프라인의 `processors` 키에서 동일한 프로세서 이름을 여러 번
> 참조해서는 안 된다.

## 에이전트로 실행하기 {#running-as-an-agent}

일반적인 VM이나 컨테이너에서는 사용자 애플리케이션이 오픈텔레메트리 라이브러리와
함께 일부 프로세스/파드에서 실행된다. 이전에는 라이브러리가 트레이스, 메트릭,
로그의 기록, 수집, 샘플링, 집계를 모두 수행한 다음, 라이브러리 익스포터를 통해
다른 영구 스토리지 백엔드로 데이터를 내보내거나 로컬 zpages에 표시했다. 이러한
패턴에는 예를 들어 다음과 같은 여러 단점이 있다:

1. 각 오픈텔레메트리 라이브러리마다 익스포터와 zpages를 네이티브 언어로 다시
   구현해야 한다.
2. 일부 프로그래밍 언어(예: Ruby, PHP)에서는 프로세스 내에서 통계 집계를
   수행하기 어렵다.
3. 오픈텔레메트리 스팬, 통계 또는 메트릭의 내보내기를 활성화하려면 애플리케이션
   사용자가 라이브러리 익스포터를 수동으로 추가하고 바이너리를 다시 배포해야
   한다. 이는 인시던트가 발생하여 사용자가 즉시 오픈텔레메트리를 사용해 문제를
   조사하고 싶을 때 특히 어렵다.
4. 애플리케이션 사용자가 익스포터를 구성하고 초기화할 책임을 져야 한다. 이러한
   작업은 오류가 발생하기 쉬우며(예: 잘못된 자격 증명이나 모니터링 대상 리소스
   설정), 사용자는 자신의 코드가 오픈텔레메트리로 “오염”되는 것을 꺼릴 수 있다.

위의 문제를 해결하기 위해 오픈텔레메트리 컬렉터를 에이전트로 실행할 수 있다.
에이전트는 VM이나 컨테이너에서 데몬으로 실행되며 라이브러리와 독립적으로 배포할
수 있다. 에이전트가 배포되어 실행되면 라이브러리로부터 트레이스, 메트릭, 로그를
가져와 다른 백엔드로 내보낼 수 있다. 또한 에이전트가 라이브러리에 구성(예:
샘플링 확률)을 푸시하는 기능을 부여할 수도 있다. 프로세스 내에서 통계 집계를
수행할 수 없는 언어의 경우 원시 측정값을 보내고 에이전트가 집계를 수행하도록 할
수 있다.

```mermaid
flowchart LR
  subgraph S1 ["#nbsp;"]
      subgraph S2 ["#nbsp;"]
        subgraph VM [VM]
            PR["프로세스 [라이브러리]"] -->|샘플 스팬, 메트릭 푸시| AB[에이전트 바이너리]
            AB -->|구성 푸시| PR
        end
        subgraph K8s-pod [K8s 파드]
            AC["`앱 컨테이너 [라이브러리]`"] --> AS[에이전트 사이드카]
            AS --> AC
        end
        subgraph K8s-node [K8s 노드]
            subgraph Pod1 [파드]
                APP1[앱] ~~~ APP2[앱]
            end
            subgraph Pod2 [파드]
                APP3[앱] ~~~ APP4[앱]
            end
            subgraph Pod3 [파드]
                APP5[앱] ~~~ APP6[앱]
            end
            subgraph AD [에이전트 데몬셋]
            end
            APP1 --> AD
            APP2 --> AD
            APP4 --> AD
            APP6 --> AD
        end
      end
      subgraph Backends ["#nbsp;"]
          AB --> BE[백엔드]
          AS --> PRM[프로메테우스 백엔드]
          AS --> JA[예거 백엔드]
          AD --> JA
      end
  end

class S2 noLines;
class VM,K8s-pod,K8s-node,Pod1,Pod2,Pod3,Backends withLines;
class PR,AB,AC,AS,APP1,APP2,APP3,APP4,APP5,APP6,AD,BE,PRM,JA nodeStyle
classDef noLines stroke:#fff,stroke-width:4px,color:#000000;
classDef withLines fill:#fff,stroke:#4f62ad,color:#000000;
classDef nodeStyle fill:#e3e8fc,stroke:#4f62ad,color:#000000;
```

> 다른 라이브러리의 개발자와 메인테이너를 위한 참고 사항: 특정 리시버를 추가하면
> Zipkin, 프로메테우스(Prometheus) 등과 같은 다른 트레이싱/모니터링
> 라이브러리에서 트레이스, 메트릭, 로그를 수락하도록 에이전트를 구성할 수 있다.
> 자세한 내용은 [리시버](#receivers)를 참고한다.

## 게이트웨이로 실행하기 {#running-as-a-gateway}

오픈텔레메트리 컬렉터는 게이트웨이 인스턴스로 실행되어 하나 이상의 에이전트나
라이브러리, 또는 지원되는 프로토콜 중 하나로 데이터를 내보내는
태스크/에이전트에서 전송하는 스팬과 메트릭을 수신할 수 있다. 컬렉터는 구성된
익스포터로 데이터를 보내도록 구성된다. 다음 그림은 배포 아키텍처를 요약한
것이다:

```mermaid
flowchart LR
  subgraph S1 ["#nbsp;"]
      subgraph S2 ["#nbsp;"]
        subgraph S3 ["#nbsp;"]
          subgraph VM [VM]
              PR["프로세스 [라이브러리]"]
          end
          subgraph K8s-pod [K8s 파드]
              AC["`앱 컨테이너 [라이브러리]`"]
          end
          subgraph K8s-node [K8s 노드]
              subgraph Pod1 [파드]
                  APP1[앱] ~~~ APP2[앱]
              end
              subgraph Pod2 [파드]
                  APP3[앱] ~~~ APP4[앱]
              end
              subgraph Pod3 [파드]
                  APP5[앱] ~~~ APP6[앱]
              end
              subgraph AD [에이전트 데몬셋]
              end
              APP1 --> AD
              APP2 --> AD
              APP4 --> AD
              APP6 --> AD
          end
        end
        subgraph S4 ["#nbsp;"]
            PR --> OTEL["`오픈텔레메트리 컬렉터 서비스`"]
            AC --> OTEL
            AD --> OTEL
            OTEL ---> BE[백엔드 X]
        end
      end
      subgraph S5 ["#nbsp;"]
        subgraph S6 ["#nbsp;"]
            JA[예거 백엔드]
        end
        subgraph S7 ["#nbsp;"]
            PRM[프로메테우스 백엔드]
        end
      end
      JA ~~~ PRM
      OTEL --> JA
      OTEL --> PRM
  end

class S1,S3,S4,S5,S6,S7,S8 noLines;
class VM,K8s-pod,K8s-node,Pod1,Pod2,Pod3 withLines;
class S2 lightLines
class PR,AC,APP1,APP2,APP3,APP4,APP5,APP6,AD,OTEL,BE,JA,PRM nodeStyle
classDef noLines stroke-width:0px,color:#000000;
classDef withLines fill:#fff,stroke:#4f62ad,color:#000000;
classDef lightLines stroke:#acaeb0,color:#000000;
classDef nodeStyle fill:#e3e8fc,stroke:#4f62ad,color:#000000;
```

오픈텔레메트리 컬렉터는 리시버가 지원하는 형식 중 하나로 다른 에이전트나
클라이언트로부터 데이터를 수신하는 등 다른 구성으로도 배포할 수 있다.
