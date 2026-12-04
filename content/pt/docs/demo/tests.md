---
title: Testes
cSpell:ignore: pytest
default_lang_commit: df7ca870f2ec59453948ced42ca0d76bfd5e53d5
---

O repositório demo contém 2 pacotes de testes ponta a ponta, ambos rodando pelo
`make` do diretório raiz.

## Testes de Frontend {#frontend-tests}

Os testes do frontend usam [Cypress](https://www.cypress.io/) para percorrer o
fluxo principal da loja virtual: navegar na página principal, abrir a página de
um produto, e completar um checkout. Eles rodam contra uma demo que já está em
execução.

```shell
make run-frontend-tests
```

## Testes de Telemetria {#telemetry-tests}

Os testes de Telemetria são um pacote [pytest](https://docs.pytest.org/)
conteinerizado que verifica se cada serviço de fato entrega os sinais que ele
deveria entregar. Ao invés de inspecionar os serviços diretamente, ele consulta
os backends que vêm junto com a demo: Jaeger para rastros, Prometheus para
métricas e OpenSearch para logs. Quais sinais cada serviço deve emitir está
declarado em:
[`test/telemetry/services.py`](https://github.com/open-telemetry/opentelemetry-demo/blob/main/test/telemetry/services.py).

Cada um desses _targets_ inicia a demo, executa os pacotes, e para a demo
novamente, então execute eles com a demo parada:

```shell
make run-telemetry-tests           # todos os serviços
make run-telemetry-tests-minimal   # somente modo mínimo
make run-telemetry-tests-agentic   # agente, mcp, e chatbot
```

Para aprender mais, veja
[Telemetry Sanity Tests](https://github.com/open-telemetry/opentelemetry-demo/tree/main/test/telemetry).
