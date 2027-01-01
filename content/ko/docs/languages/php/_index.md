---
title: PHP
description: >-
  <img width="35" class="img-initial otel-icon" src="/img/logos/32x32/PHP.svg"
  alt="PHP"> PHP로 작성한 오픈텔레메트리의 언어별 구현체.
redirects:
  - { from: /php/*, to: ':splat' }
  - { from: /docs/php/*, to: ':splat' }
weight: 180
cSpell:ignore: mbstring opcache
---

{{% docs/languages/index-intro php /%}}

## 참고 자료

- [PHP용 오픈텔레메트리 깃허브](https://github.com/open-telemetry/opentelemetry-php)
- [예제](https://github.com/open-telemetry/opentelemetry-php/tree/main/examples)

## 요구 사항

PHP용 오픈텔레메트리 SDK는 [www.php.net/supported-versions](https://www.php.net/supported-versions.php)
에 따라 
모든 공식 PHP 버전을 지원하는 것을 목표로 하며,
PHP 버전의 지원 종료(End of Life) 후 12개월 이내에 
해당 버전에 대한 지원이 중단된다.

자동 계측(Auto-instrumentation)을 사용하려면 PHP 버전 8.0 이상이 필요하다.

### 의존성

일부 `SDK` 및 `Contrib` 패키지는 
[HTTP Factories (PSR-17)](https://www.php-fig.org/psr/psr-17/)와 
[php-http/async-client](https://docs.php-http.org/en/latest/clients.html)의 구현체에 모두 의존성을 가진다. 
특정 표준을 구현하는 적절한 컴포저(composer) 패키지는 [packagist.org](https://packagist.org/)
에서 찾을 수 있다.

`PSR-17 (HTTP factories)`
구현체를 찾으려면 [http-factory-implementations](https://packagist.org/providers/psr/http-factory-implementation)를,
`php-http/async-client` 구현체를 찾으려면
[async-client-implementations](https://packagist.org/providers/php-http/async-client-implementation)를 참조한다.

### 선택적 PHP 확장 기능(extension)

| 확장                                                                 | 목적                                                           |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [ext-grpc](https://github.com/grpc/grpc/tree/master/src/php)              | OTLP exporter 전송 방식으로 gRPC를 사용하기 위해 필요     |
| [ext-mbstring](https://www.php.net/manual/en/book.mbstring.php)           | 대체 구현인 `symfony/polyfill-mbstring` 보다 더 높은 성능 제공   |
| [ext-zlib](https://www.php.net/manual/en/book.zlib.php)                   | 내보낸 데이터를 압축하려는 경우 사용                              |
| [ext-ffi](https://www.php.net/manual/en/book.ffi.php)                     | 파이버(Fiber) 기반 컨텍스트 저장소에 사용                                       |
| [ext-protobuf](https://github.com/protocolbuffers/protobuf/tree/main/php) | otlp+protobuf 방식으로 데이터를 내보낼 때 _상당한_ 향상 제공 |

#### ext-ffi

`OTEL_PHP_FIBERS_ENABLED` 의 환경 변수를 `true` 설정하여 파이버 지원을
활성화할 수 있다. `CLI` 가 아닌 SAPI에서 파이버를 사용할 경우, 바인딩을
미리 로드해야 할 수도 있다. 이를 위한 한 가지 방법은
[`ffi.preload`](https://www.php.net/manual/en/ffi.configuration.php#ini.ffi.preload)
를 `src/Context/fiber/zend_observer_fiber.h` 로 설정하고,
[`opcache.preload`](https://www.php.net/manual/en/opcache.preloading.php)를
`vendor/autoload.php` 로 설정하는 것이다.

#### ext-protobuf

[native protobuf library](https://packagist.org/packages/google/protobuf)는
확장 기능보다 상당히 느리다. 확장 기능을 사용하는 것을 강력히 
권장한다.

## 설정

PHP용 오픈텔레메트리는 
[packagist](https://packagist.org/packages/open-telemetry/)를 통해 
여러 패키지 형태로 
배포된다. 필요한 패키지만 설치하는 것을 권장하며, 최소한으로
필요한 패키지는 일반적으로 `API`, `Context`, `SDK` 그리고 익스포터(exporter) 이다.

코드에서는 `API` 패키지에 포함된 클래스와 인터페이스만 의존하도록 하는 것을
강력히 권장한다.
