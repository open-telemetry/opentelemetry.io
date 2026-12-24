---
title: 서비스별 로그 지원 현황
linkTitle: 로그 지원 현황
aliases: [log_service_features, logging-features, ../logging-features]
default_lang_commit: 700ebb103b47ed58fc6497dc6dcc5c7c64614469
drifted_from_default: true
---

| 서비스             | 언어       | OTLP 로그 |
| ------------------ | ---------- | --------- |
| 회계               | .NET       | ✅        |
| 광고               | Java       | ✅        |
| 에이전트           | Python     | 🚧        |
| 장바구니           | .NET       | ✅        |
| 챗봇               | Python     | 🚧        |
| 주문 처리          | Go         | ✅        |
| 통화               | C++        | ✅        |
| 이메일             | Ruby       | ✅        |
| Flagd              | Go         | 🚧        |
| Flagd-ui           | Elixir     | 🚧        |
| 사기 탐지          | Kotlin     | ✅        |
| 프론트엔드         | TypeScript | ✅        |
| 프론트엔드 프록시  | Envoy      | ✅        |
| 이미지 제공 서비스 | NGINX      | 🚧        |
| 부하 생성기        | Python     | ✅        |
| MCP                | Python     | 🚧        |
| 결제               | JavaScript | ✅        |
| 상품 카탈로그      | Go         | ✅        |
| 견적               | PHP        | ✅        |
| 추천               | Python     | ✅        |
| 배송               | Rust       | ✅        |

프론트엔드 로그 지원은 서버(`frontend`)에 해당한다. 브라우저
계측(`frontend-web`)은 OTLP 로그를 내보내지 않는다.

이모지 범례:

- 완료: ✅
- 해당 없음: 🔕
- 미구현: 🚧
