---
default_lang_commit: e5f650b405b1cd001b0994c3d553638e0c0366c1
---

## 프로메테우스 {#prometheus}

메트릭 데이터를 [프로메테우스](https://prometheus.io/)로 보내려면 다음 두 방법
중 하나를 사용할 수 있다.

- [프로메테우스의 OTLP 리시버를 활성화](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)하고
  [OTLP 익스포터](#otlp)를 사용한다(권장).
- 프로메테우스 익스포터를 사용한다. 이 익스포터는 HTTP 서버를 시작하는
  `MetricReader`로, 서버는 요청을 받으면 메트릭을 수집하여 프로메테우스 텍스트
  형식으로 직렬화한다.

### 백엔드 설정 {#prometheus-setup}

프로메테우스 서버를 백엔드로 실행하고 메트릭 스크레이핑을 시작하려면
[프로메테우스 시작하기 가이드](https://prometheus.io/docs/prometheus/latest/getting_started/)를
참고한다.

OTLP 리시버를 활성화하려면
[프로메테우스의 OTLP 리시버 활성화 가이드](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)를
참고한다.
