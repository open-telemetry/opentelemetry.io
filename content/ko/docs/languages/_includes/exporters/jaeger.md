---
default_lang_commit: 6894a64b96cdd29faea3b89ea3821fe77a5c299a
---

## 예거 {#jaeger}

### 백엔드 설정 {#jaeger-backend-setup}

[예거](https://www.jaegertracing.io/)는 트레이스 데이터를 수신하기 위해 OTLP를
기본적으로 지원한다. 도커 컨테이너에서 예거를 실행하여 포트 16686에서 UI에
접근할 수 있도록 하고 포트 4317과 4318에서 OTLP를 활성화할 수 있다.

```shell
docker run --rm \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 9411:9411 \
  jaegertracing/jaeger:latest
```

### 사용법 {#jaeger-usage}

이제 지침에 따라 [OTLP 익스포터](#otlp-dependencies)를 설정한다.
