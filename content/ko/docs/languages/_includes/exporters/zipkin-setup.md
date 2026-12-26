---
default_lang_commit: 5127ecbe7b2fd89cee1db8a94fbc9ec3577b6b77
---

## Zipkin {#zipkin}

### 백엔드 설정 {#zipkin-setup}

> [!NOTE]
>
> Zipkin 또는 Zipkin과 호환되는 백엔드를 이미 설정했다면 이 절을 건너뛰고
> 애플리케이션의 [Zipkin 익스포터 의존성](#zipkin-dependencies)을 설정할 수
> 있다.

다음 명령을 실행하여 도커 컨테이너에서 [Zipkin](https://zipkin.io/)을 실행할 수
있다.

```shell
docker run --rm -d -p 9411:9411 --name zipkin openzipkin/zipkin
```
