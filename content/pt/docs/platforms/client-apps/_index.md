---
title: Aplicativos cliente
description: >-
  Use o OpenTelemetry em aplicativos controlados pelo usuário final, executados
  em dispositivos como celulares, computadores e quiosques.
aliases: [android, client-apps/overview]
default_lang_commit: ee4432b2616388953be73097ca6742e339ba817a
cSpell:ignore: contentful
---

Aplicativos cliente apresentam desafios de observabilidade diferentes dos
ambientes de servidor. Eles são executados em dispositivos que você não
controla, com condições de rede, recursos de hardware e comportamentos de uso
variáveis.

## Por que a observabilidade no cliente é importante

A monitoração tradicional do lado do servidor mostra o que acontece nos seus
sistemas de backend, mas não revela toda a experiência do usuário. A
observabilidade no cliente ajuda você a:

- **Entender a experiência real do usuário**: ver os tempos de carregamento, as
  taxas de quadros e a capacidade de resposta que os usuários realmente
  experimentam.
- **Depurar problemas com contexto**: correlacionar erros com características do
  dispositivo, condições de rede e ações do usuário.
- **Acompanhar transações de ponta a ponta**: conectar operações do cliente aos
  rastros do backend para obter rastreamento distribuído completo.
- **Monitorar a integridade do aplicativo em escala**: agregar telemetria da sua
  base de usuários para identificar padrões e tendências.

## Diferenças em relação à instrumentação no servidor

Ao instrumentar aplicativos cliente, considere estes fatores:

- **Limitações de recursos**: dispositivos móveis e navegadores têm recursos
  limitados de CPU, memória e bateria. A coleta de telemetria precisa ser
  eficiente para não afetar o desempenho do aplicativo.
- **Variabilidade da rede**: usuários podem ter conectividade lenta,
  intermitente ou inexistente. Use bufferização offline e exportações em lote
  para lidar com a instabilidade da rede.
- **Gerenciamento de sessões**: acompanhe as sessões dos usuários para agrupar
  telemetria relacionada e entender as jornadas entre várias inicializações do
  aplicativo.
- **Privacidade e consentimento**: aplicativos cliente frequentemente coletam
  dados sujeitos a regulamentações de privacidade. Planeje a minimização de
  dados, o gerenciamento de consentimento e a redação de atributos.
- **Volume de dados**: com potencialmente milhões de usuários, estratégias de
  amostragem são essenciais para controlar custos e manter dados
  representativos.

## Monitoramento de usuários reais (RUM)

O OpenTelemetry oferece suporte a padrões de monitoramento de usuários reais
(RUM, na sigla em inglês), que capturam como as pessoas usam seu aplicativo:

- **Desempenho de carregamento de páginas e telas**: tempo até o primeiro byte,
  primeira renderização de conteúdo e conclusão do carregamento.
- **Interações do usuário**: cliques, padrões de navegação e envio de
  formulários.
- **Erros e falhas**: exceções não tratadas, eventos de ANR e taxas de erro.
- **Carregamento de recursos**: duração das solicitações de rede, taxas de
  acerto de cache e tamanhos dos recursos.

## Conexão com o backend

A telemetria do cliente é mais útil quando conectada aos rastros do backend.
Propague o contexto de rastreamento nas solicitações HTTP para manter a
visibilidade de ponta a ponta:

```text
Aplicativo cliente → Gateway de API → Serviços de backend → Banco de dados
         │                  │                   │                  │
         └──────────────────┴───────────────────┴──────────────────┘
                       Rastros correlacionados
```

Configure o SDK do cliente para injetar os cabeçalhos de rastreamento
(`traceparent`, `tracestate`) e garanta que os serviços de backend propaguem
esse contexto durante suas operações.
