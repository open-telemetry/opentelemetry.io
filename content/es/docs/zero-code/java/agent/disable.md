---
title: Supresión de instrumentación específica
linkTitle: Supresión de instrumentación
weight: 12
default_lang_commit: 16f5ca5d4978362073480db0c93fe2db374b087e
# prettier-ignore
cSpell:ignore: activej akka armeria avaje clickhouse couchbase datasource dbcp Dotel dropwizard dubbo elasticjob finatra helidon hikari hikaricp httpasyncclient httpclient hystrix javalin jaxrs jaxws jedis jfinal jodd kotlinx ktor logmanager mojarra mybatis myfaces nats okhttp openai oshi payara pekko powerjob rabbitmq ratpack rediscala redisson restlet rocketmq shenyu spymemcached twilio vaadin vertx vibur webflux webmvc
---

## Deshabilitar el agente por completo

{{% config_option name="otel.javaagent.enabled" %}}

Establece el valor en `false` para deshabilitar el agente por completo.

{{% /config_option %}}

## Habilitar solo instrumentación específica

Puedes deshabilitar toda la instrumentación automática predeterminada y volver a
habilitar instrumentaciones individuales de forma selectiva. Esto puede ser útil
para reducir la sobrecarga de inicio o para tener más control sobre qué
instrumentación se aplica.

{{% config_option name="otel.instrumentation.common.default-enabled" %}}
Establece el valor en `false` para deshabilitar toda la instrumentación del
agente.
{{% /config_option %}}

{{% config_option name="otel.instrumentation.[name].enabled" %}} Establece el
valor en `true` para habilitar individualmente cada instrumentación deseada.
{{% /config_option %}}

> [!WARNING]
>
> Algunas instrumentaciones dependen de otras para funcionar correctamente. Al
> habilitar instrumentaciones de forma selectiva, asegúrate de habilitar también
> sus dependencias transitivas. Determinar esta relación de dependencias queda
> como ejercicio para el usuario. Esto se considera un uso avanzado y no se
> recomienda para la mayoría de los usuarios.

## Habilitar solo la instrumentación manual

Puedes suprimir todas las instrumentaciones automáticas y mantener el soporte
para la instrumentación manual con `@WithSpan` y las interacciones normales con
la API usando
`-Dotel.instrumentation.common.default-enabled=false -Dotel.instrumentation.opentelemetry-api.enabled=true -Dotel.instrumentation.opentelemetry-instrumentation-annotations.enabled=true`

## Suprimir instrumentación específica del agente

Puedes suprimir la instrumentación del agente para bibliotecas específicas.

{{% config_option name="otel.instrumentation.[name].enabled" %}} Establece el
valor en `false` para suprimir la instrumentación del agente para bibliotecas
específicas, donde `[name]` es el nombre de instrumentación correspondiente:
{{% /config_option %}}

| Biblioteca/Framework                             | Nombre de la instrumentación                |
| ------------------------------------------------ | ------------------------------------------- |
| Trazado de métodos adicionales                   | `methods`                                   |
| Anotaciones de trazado adicionales               | `external-annotations`                      |
| Activej HTTP                                     | `activej-http`                              |
| Avaje Jex                                        | `avaje-jex`                                 |
| Akka Actor                                       | `akka-actor`                                |
| Akka HTTP                                        | `akka-http`                                 |
| Alibaba Druid                                    | `alibaba-druid`                             |
| Apache Axis2                                     | `axis2`                                     |
| Apache Camel                                     | `camel`                                     |
| Apache Cassandra                                 | `cassandra`                                 |
| Apache CXF                                       | `cxf`                                       |
| Apache DBCP                                      | `apache-dbcp`                               |
| Apache Dubbo                                     | `apache-dubbo`                              |
| Apache ElasticJob                                | `apache-elasticjob`                         |
| Apache Geode                                     | `geode`                                     |
| Apache HttpAsyncClient                           | `apache-httpasyncclient`                    |
| Apache HttpClient                                | `apache-httpclient`                         |
| Apache Iceberg                                   | `iceberg`                                   |
| Apache Kafka                                     | `kafka`                                     |
| Apache MyFaces                                   | `jsf-myfaces`                               |
| Apache Pekko Actor                               | `pekko-actor`                               |
| Apache Pekko HTTP                                | `pekko-http`                                |
| Apache Pulsar                                    | `pulsar`                                    |
| Apache RocketMQ                                  | `rocketmq-client`                           |
| Apache Shenyu                                    | `apache-shenyu`                             |
| Apache Struts 2                                  | `struts`                                    |
| Apache Tapestry                                  | `tapestry`                                  |
| Apache Tomcat                                    | `tomcat`                                    |
| Apache Wicket                                    | `wicket`                                    |
| Armeria                                          | `armeria`                                   |
| AsyncHttpClient (AHC)                            | `async-http-client`                         |
| AWS Lambda                                       | `aws-lambda`                                |
| AWS SDK                                          | `aws-sdk`                                   |
| Azure SDK                                        | `azure-core`                                |
| Clickhouse Client                                | `clickhouse`                                |
| Couchbase                                        | `couchbase`                                 |
| C3P0                                             | `c3p0`                                      |
| Dropwizard Views                                 | `dropwizard-views`                          |
| Dropwizard Metrics                               | `dropwizard-metrics`                        |
| Eclipse Grizzly                                  | `grizzly`                                   |
| Eclipse Jersey                                   | `jersey`                                    |
| Eclipse Jetty                                    | `jetty`                                     |
| Eclipse Jetty HTTP Client                        | `jetty-httpclient`                          |
| Eclipse Metro                                    | `metro`                                     |
| Eclipse Mojarra                                  | `jsf-mojarra`                               |
| Eclipse Vert.x HttpClient                        | `vertx-http-client`                         |
| Eclipse Vert.x Kafka Client                      | `vertx-kafka-client`                        |
| Eclipse Vert.x Redis Client                      | `vertx-redis-client`                        |
| Eclipse Vert.x RxJava                            | `vertx-rx-java`                             |
| Eclipse Vert.x SQL Client                        | `vertx-sql-client`                          |
| Eclipse Vert.x Web                               | `vertx-web`                                 |
| Elasticsearch API client                         | `elasticsearch-api-client`                  |
| Elasticsearch client                             | `elasticsearch-transport`                   |
| Elasticsearch REST client                        | `elasticsearch-rest`                        |
| Failsafe                                         | `failsafe`                                  |
| Finagle                                          | `finagle-http`                              |
| Google Guava                                     | `guava`                                     |
| Google HTTP client                               | `google-http-client`                        |
| Google Web Toolkit                               | `gwt`                                       |
| Grails                                           | `grails`                                    |
| GraphQL Java                                     | `graphql-java`                              |
| GRPC                                             | `grpc`                                      |
| Helidon                                          | `helidon`                                   |
| Hibernate                                        | `hibernate`                                 |
| Hibernate Reactive                               | `hibernate-reactive`                        |
| HikariCP                                         | `hikaricp`                                  |
| InfluxDB                                         | `influxdb`                                  |
| Java HTTP Client                                 | `java-http-client`                          |
| Java HTTP Server                                 | `java-http-server`                          |
| Java `HttpURLConnection`                         | `http-url-connection`                       |
| Java JDBC                                        | `jdbc`                                      |
| Java JDBC `DataSource`                           | `jdbc-datasource`                           |
| Java RMI                                         | `rmi`                                       |
| Java Runtime                                     | `runtime-telemetry`                         |
| Java Servlet                                     | `servlet`                                   |
| java.util.concurrent                             | `executors`                                 |
| java.util.logging                                | `java-util-logging`                         |
| Javalin                                          | `javalin`                                   |
| JAX-RS (Client)                                  | `jaxrs-client`                              |
| JAX-RS (Server)                                  | `jaxrs`                                     |
| JAX-WS                                           | `jaxws`                                     |
| JBoss Logging Appender                           | `jboss-logmanager-appender`                 |
| JBoss Logging MDC                                | `jboss-logmanager-mdc`                      |
| JFinal                                           | `jfinal`                                    |
| JMS                                              | `jms`                                       |
| Jodd HTTP                                        | `jodd-http`                                 |
| JSP                                              | `jsp`                                       |
| K8s Client                                       | `kubernetes-client`                         |
| Ktor                                             | `ktor`                                      |
| kotlinx.coroutines                               | `kotlinx-coroutines`                        |
| Log4j Appender                                   | `log4j-appender`                            |
| Log4j MDC (1.x)                                  | `log4j-mdc`                                 |
| Log4j Context Data (2.x)                         | `log4j-context-data`                        |
| Logback Appender                                 | `logback-appender`                          |
| Logback MDC                                      | `logback-mdc`                               |
| Micrometer                                       | `micrometer`                                |
| MongoDB                                          | `mongo`                                     |
| MyBatis                                          | `mybatis`                                   |
| NATS Client                                      | `nats`                                      |
| Netflix Hystrix                                  | `hystrix`                                   |
| Netty                                            | `netty`                                     |
| OkHttp                                           | `okhttp`                                    |
| OpenLiberty                                      | `liberty`                                   |
| OpenAI                                           | `openai`                                    |
| OpenSearch Java                                  | `opensearch-java`                           |
| OpenSearch REST                                  | `opensearch-rest`                           |
| OpenTelemetry Extension Annotations              | `opentelemetry-extension-annotations`       |
| OpenTelemetry Instrumentation Annotations        | `opentelemetry-instrumentation-annotations` |
| OpenTelemetry API                                | `opentelemetry-api`                         |
| Oracle UCP                                       | `oracle-ucp`                                |
| OSHI (Operating System and Hardware Information) | `oshi`                                      |
| Payara                                           | `payara`                                    |
| Play Framework                                   | `play`                                      |
| Play WS HTTP Client                              | `play-ws`                                   |
| Powerjob                                         | `powerjob`                                  |
| Quarkus                                          | `quarkus`                                   |
| Quartz                                           | `quartz`                                    |
| R2DBC                                            | `r2dbc`                                     |
| RabbitMQ Client                                  | `rabbitmq`                                  |
| Ratpack                                          | `ratpack`                                   |
| ReactiveX RxJava                                 | `rxjava`                                    |
| Reactor                                          | `reactor`                                   |
| Reactor Kafka                                    | `reactor-kafka`                             |
| Reactor Netty                                    | `reactor-netty`                             |
| Redis Jedis                                      | `jedis`                                     |
| Redis Lettuce                                    | `lettuce`                                   |
| Rediscala                                        | `rediscala`                                 |
| Redisson                                         | `redisson`                                  |
| Restlet                                          | `restlet`                                   |
| Scala ForkJoinPool                               | `scala-fork-join`                           |
| Spark Web Framework                              | `spark`                                     |
| Spring Batch                                     | `spring-batch`                              |
| Spring Boot Actuator Autoconfigure               | `spring-boot-actuator-autoconfigure`        |
| Spring Cloud AWS                                 | `spring-cloud-aws`                          |
| Spring Cloud Gateway                             | `spring-cloud-gateway`                      |
| Spring Core                                      | `spring-core`                               |
| Spring Data                                      | `spring-data`                               |
| Spring JMS                                       | `spring-jms`                                |
| Spring Integration                               | `spring-integration`                        |
| Spring Kafka                                     | `spring-kafka`                              |
| Spring Pulsar                                    | `spring-pulsar`                             |
| Spring RabbitMQ                                  | `spring-rabbit`                             |
| Spring RMI                                       | `spring-rmi`                                |
| Spring Scheduling                                | `spring-scheduling`                         |
| Spring Security Config                           | `spring-security-config`                    |
| Spring Web                                       | `spring-web`                                |
| Spring WebFlux                                   | `spring-webflux`                            |
| Spring Web MVC                                   | `spring-webmvc`                             |
| Spring Web Services                              | `spring-ws`                                 |
| Spymemcached                                     | `spymemcached`                              |
| Tomcat JDBC                                      | `tomcat-jdbc`                               |
| Twilio SDK                                       | `twilio`                                    |
| Twitter Finatra                                  | `finatra`                                   |
| Undertow                                         | `undertow`                                  |
| Vaadin                                           | `vaadin`                                    |
| Vibur DBCP                                       | `vibur-dbcp`                                |
| XXL-JOB                                          | `xxl-job`                                   |
| ZIO                                              | `zio`                                       |

**Nota:** Al usar variables de entorno, los guiones (`-`) deben convertirse en
guiones bajos (`_`). Por ejemplo, para suprimir las trazas de la biblioteca
`akka-actor`, establece `OTEL_INSTRUMENTATION_AKKA_ACTOR_ENABLED` en `false`.

## Supresión de spans de controlador y/o vista

Algunas instrumentaciones (por ejemplo, la instrumentación de Spring Web MVC)
producen spans [SpanKind.Internal](/docs/specs/otel/trace/api/#spankind) para
capturar la ejecución del controlador y/o de la vista. Estos spans se pueden
suprimir con las opciones de configuración siguientes, sin suprimir la
instrumentación completa, lo que también deshabilitaría la captura de
`http.route` y del nombre de span asociado en el span padre
[SpanKind.Server](/docs/specs/otel/trace/api/#spankind).

{{% config_option
name="otel.instrumentation.common.experimental.controller-telemetry.enabled"
default=false
%}} Establece el valor en `true` para habilitar la telemetría del controlador.
{{% /config_option %}}

{{% config_option
name="otel.instrumentation.common.experimental.view-telemetry.enabled"
default=false
%}} Establece el valor en `true` para habilitar la telemetría de la vista.
{{% /config_option %}}

## Comportamiento de supresión de spans de instrumentación

Algunas bibliotecas que este agente instrumenta usan, a su vez, bibliotecas de
más bajo nivel que también están instrumentadas. Normalmente, esto daría lugar a
spans anidados con datos de telemetría duplicados. Por ejemplo:

- Los spans producidos por la instrumentación del cliente HTTP de Reactor Netty
  tendrían spans de cliente HTTP duplicados producidos por la instrumentación de
  Netty;
- Los spans de Dynamo DB producidos por la instrumentación del AWS SDK tendrían
  spans hijos de cliente HTTP producidos por su biblioteca interna de cliente
  HTTP (que también está instrumentada);
- Los spans producidos por la instrumentación de Tomcat tendrían spans de
  servidor HTTP duplicados producidos por la instrumentación genérica de la API
  de Servlet.

El agente de Java evita estas situaciones detectando y suprimiendo los spans
anidados que duplican datos de telemetría. El comportamiento de supresión se
puede configurar con la siguiente opción:

{{% config_option name="otel.instrumentation.experimental.span-suppression-strategy" %}}

La estrategia de supresión de spans del agente de Java. Se admiten las
siguientes 3 estrategias:

- `semconv`: el agente suprimirá las convenciones semánticas duplicadas. Este es
  el comportamiento predeterminado del agente de Java.
- `span-kind`: el agente suprimirá los spans del mismo tipo (excepto
  `INTERNAL`).
- `none`: el agente no suprimirá nada en absoluto. **No recomendamos usar esta
  opción para nada que no sea depuración, ya que genera muchos datos de
  telemetría duplicados**.

{{% /config_option %}}

Por ejemplo, supongamos que instrumentamos un cliente de base de datos que
internamente usa el cliente HTTP de Reactor Netty, que a su vez usa Netty.

Usar la estrategia de supresión predeterminada `semconv` daría como resultado 2
spans `CLIENT` anidados:

- Span `CLIENT` con atributos semánticos de cliente de base de datos, emitido
  por la instrumentación del cliente de base de datos;
- Span `CLIENT` con atributos semánticos de cliente HTTP, emitido por la
  instrumentación de Reactor Netty.

La instrumentación de Netty se suprimiría, ya que duplica la instrumentación del
cliente HTTP de Reactor Netty.

Usar la estrategia de supresión `span-kind` daría como resultado un solo span:

- Span `CLIENT` con atributos semánticos de cliente de base de datos, emitido
  por la instrumentación del cliente de base de datos.

Tanto la instrumentación de Reactor Netty como la de Netty se suprimirían, ya
que también emiten spans `CLIENT`.

Por último, usar la estrategia de supresión `none` daría como resultado 3 spans:

- Span `CLIENT` con atributos semánticos de cliente de base de datos, emitido
  por la instrumentación del cliente de base de datos;
- Span `CLIENT` con atributos semánticos de cliente HTTP, emitido por la
  instrumentación de Reactor Netty;
- Span `CLIENT` con atributos semánticos de cliente HTTP, emitido por la
  instrumentación de Netty.
