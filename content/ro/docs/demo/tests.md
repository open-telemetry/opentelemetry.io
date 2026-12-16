---
title: Teste
cSpell:ignore: pytest
default_lang_commit: 7bb729bfb7f1171aff59e8d4f707af1ceb7e491f
---

Repertoriul demonstrativ include două suite de teste end-to-end, ambele fiind
rulate prin intermediul `make` din directorul rădăcină.

## Teste de frontend {#frontend-tests}

Testele de frontend utilizează [Cypress](https://www.cypress.io/) pentru a
parcurge fluxurile principale ale magazinului web: navigarea pe pagina
principală, accesarea paginii unui produs și finalizarea procesului de comandă.
Acestea rulează pe o versiune demonstrativă deja activă:

```shell
make run-frontend-tests
```

## Teste de telemetrie {#telemetry-tests}

Testele de telemetrie constituie o suită [pytest](https://docs.pytest.org/)
rulată în containere, care verifică dacă fiecare serviciu transmite,
într-adevăr, semnalele pe care ar trebui să le genereze. În loc să inspecteze
direct serviciile, suita interoga sistemele backend incluse în demonstrație:
Jaeger pentru urme (traces), Prometheus pentru metrici și OpenSearch pentru
jurnale (logs). Semnalele pe care se așteaptă să le emită fiecare serviciu sunt
specificate în fișierul
[`test/telemetry/services.py`](https://github.com/open-telemetry/opentelemetry-demo/blob/main/test/telemetry/services.py).

Fiecare dintre aceste ținte pornește demonstrația, rulează suita și oprește din
nou demonstrația, așa că rulează-le cu demonstrația oprită:

```shell
make run-telemetry-tests           # all services
make run-telemetry-tests-minimal   # minimal mode only
make run-telemetry-tests-agentic   # agent, mcp, and chatbot
```

Pentru a afla mai multe, vezi
[Teste de verificare a integrității telemetriei](https://github.com/open-telemetry/opentelemetry-demo/tree/main/test/telemetry).
