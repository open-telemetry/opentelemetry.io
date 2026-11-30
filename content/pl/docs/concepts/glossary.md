---
title: Glosariusz
description:
  Definicje i konwencje dotyczące terminów stosowanych w OpenTelemetry.
weight: 200
default_lang_commit: c9001de650942867f8e99e34d21730ac3d43eae4
---

Ten glosariusz definiuje terminologię i [pojęcia](/docs/concepts/) specyficzne
dla projektu OpenTelemetry oraz wyjaśnia, jak używać terminów z dziedziny
obserwowalności w kontekście OpenTelemetry.

Dokumentujemy również pisownię, także dotyczącą wielkości liter, gdy jest to
pomocne. Przykłady: [OpenTelemetry](#opentelemetry) i [OTel](#otel).

## Terminy {#terms}

### Agregacja (ang. _aggregation_) {#aggregation}

Proces łączenia wielu pomiarów w dokładne lub szacunkowe statystyki dotyczące
pomiarów wykonanych w określonym przedziale czasowym podczas działania programu.
Stosowana przez [źródło danych](#data-source) typu [metryka](#metric).

### API {#api}

Application Programming Interface. W projekcie OpenTelemetry używane do
definiowania sposobu generowania danych telemetrycznych dla każdego
[źródła danych](#data-source).

### Aplikacja (ang. _application_) {#application}

Jedna lub więcej [usług](#service) zaprojektowanych dla użytkowników końcowych
lub dla innych aplikacji.

### APM {#apm}

Monitorowanie Wydajności Aplikacji (ang. _Application Performance Monitoring_)
obejmuje monitorowanie aplikacji, ich wydajności (szybkości, niezawodności,
dostępności itp.) w celu wykrywania problemów, ostrzeganie o nich oraz narzędzia
do znajdowania pierwotnych przyczyn problemów

### Atrybut (ang. _attribute_) {#attribute}

Termin OpenTelemetry oznaczający [metadane](#metadata). Dodaje pary
klucz-wartość do encji wytwarzającej telemetrię. Stosowany we wszystkich
[sygnałach](#signal) i [zasobach](#resource). Zobacz [specyfikację
atrybutów][attribute].

### Automatyczna instrumentacja (ang. _automatic instrumentation_) {#automatic-instrumentation}

Odnosi się do metod zbierania telemetrii, które nie wymagają od użytkownika
końcowego modyfikacji kodu źródłowego aplikacji. Metody różnią się w zależności
od języka programowania; przykłady obejmują wstrzykiwanie kodu bajtowego lub
dynamiczną modyfikację kodu wykonywanego, tzw. "monkey patching".

### Bagaż (ang. _baggage_) {#baggage}

Mechanizm propagacji [metadanych](#metadata) ułatwiający ustalenie związku
przyczynowego między zdarzeniami i usługami. Zobacz [specyfikację
bagażu][baggage].

### Liczebność (ang. _cardinality_) {#cardinality}

Liczba unikalnych wartości dla danego [atrybutu](#attribute) lub zestawu
atrybutów. Wysoka liczebność oznacza wiele unikalnych wartości, co może wpływać
na wydajność i wymagania magazynowe backendów telemetrii oraz na pamięć używaną
przez SDK [metryk](#metric). Na przykład atrybut `user_id` miałby wysoką
liczebność, natomiast atrybut `status_code` z wartościami takimi jak "200",
"404", "500" miałby niską liczebność.

### Limit liczebności (ang. _cardinality limit_) {#cardinality-limit}

Konfigurowalny limit liczby unikalnych kombinacji atrybutów śledzonych przez SDK
[metryk](#metric). Ogranicza zużycie pamięci i obowiązuje dla każdego strumienia
metryki osobno. Po osiągnięciu limitu kolejne kombinacje są agregowane w jeden
punkt danych sygnalizujący przepełnienie i oznaczony atrybutem
`otel.metric.overflow=true`. Zobacz
[Limity liczebności](/docs/concepts/signals/metrics/#cardinality-limits).

### Biblioteka kliencka (ang. _client library_) {#client-library}

Zobacz [bibliotekę instrumentowaną](#instrumented-library).

### Aplikacja po stronie klienta (ang. _client-side app_) {#client-side-app}

Komponent [aplikacji](#application), który nie działa wewnątrz prywatnej
infrastruktury i jest zazwyczaj używany bezpośrednio przez użytkowników
końcowych. Przykłady: aplikacje przeglądarkowe, aplikacje mobilne oraz aplikacje
działające na urządzeniach IoT.

### Kolektor (ang. _Collector_) {#collector}

[OpenTelemetry Collector][] (w skrócie: Kolektor) to implementacja niezależna od
dostawcy, która odbiera, przetwarza i eksportuje dane telemetryczne. Pojedynczy
plik binarny, który można wdrożyć jako agenta lub bramę.

> **Pisownia**: Odnosząc się do [OpenTelemetry Collector][], zawsze pisz
> Kolektor z wielkiej litery. Użycie samego "Kolektor" również jest dopuszczalne
> &mdash; np. "konfiguracja Kolektora".

[OpenTelemetry Collector]: /docs/collector/

### Contrib {#contrib}

[Biblioteki instrumentacji](#instrumentation-library) oraz
[Kolektor](#collector) oferują zestaw podstawowych funkcji, a także dedykowane
repozytorium contrib z funkcjami dodatkowymi, w tym Eksportery różnych
dostawców.

### Propagacja kontekstu (ang. _context propagation_) {#context-propagation}

Umożliwia wszystkim [źródłom danych](#data-source) współdzielenie mechanizmu
kontekstu do przechowywania stanu i dostępu do danych w całym cyklu życia
[transakcji](#transaction). Zobacz [specyfikację propagacji
kontekstu][context propagation].

### DAG {#dag}

[Skierowany graf acykliczny][dag] (ang. _Directed Acyclic Graph_).

### Źródło danych (ang. _data source_) {#data-source}

Zobacz [Sygnał](#signal).

### Wymiar (ang. _dimension_) {#dimension}

Termin używany wyłącznie w kontekście [metryk](#metric). Zobacz
[Atrybut](#attribute).

### Trasowanie rozproszone (ang. _distributed tracing_) {#distributed-tracing}

Trasowanie rozproszone śledzi przebieg pojedynczego [żądania](#request), zwanego
[trasą](#trace), w miarę jak jest obsługiwane przez [usługi](#service)
składające się na [aplikację](#application). Przekracza granice procesów, sieci
i zabezpieczeń.

Zobacz [Trasowanie rozproszone][distributed tracing].

### Dystrybucja (ang. _distribution_) {#distribution}

Dystrybucja to dostosowana wersja repozytorium nadrzędnego OpenTelemetry. Zobacz
[Dystrybucje][distributions].

### Encja (ang. _entity_) {#entity}

Zbiór [atrybutów](#attribute) identyfikujących i opisujących obiekt fizyczny lub
logiczny. Encje są zazwyczaj powiązane z telemetrią. Na przykład encja CPU
opisuje fizyczny procesor, podczas gdy encja usługi opisuje logiczną grupę
procesów składających się na usługę HTTP lub inną.

### Zdarzenie (ang. _event_) {#event}

Zdarzenie to [rekord logu](#log-record) z nazwą zdarzenia i dobrze znaną
strukturą. Na przykład zdarzenia przeglądarki w OpenTelemetry stosują określoną
konwencję nazewnictwa i są nośnikiem zestawu danych w określonej strukturze.

### Eksporter (ang. _exporter_) {#exporter}

Zapewnia funkcjonalność wysyłania telemetrii do odbiorców. Eksportery mogą
działać w trybie wysyłania (ang. _push_) lub udostępniania (ang. _pull_).

### Pole (ang. _field_) {#field}

Termin używany specyficznie przez [rekordy logów](#log-record).
[Metadane](#metadata) można dodać przez zdefiniowane pola, w tym
[atrybuty](#attribute) i [zasób](#resource). Inne pola również mogą być
traktowane jako metadane, w tym stopień ważności i informacje o trasie. Zobacz
[specyfikację pól][field].

### gRPC {#grpc}

Wydajny, otwartoźródłowy uniwersalny framework [RPC](#rpc). Zobacz
[gRPC](https://grpc.io).

### HTTP {#http}

Skrót od [Hypertext Transfer Protocol][http].

### Biblioteka instrumentowana (ang. _instrumented library_) {#instrumented-library}

Oznacza [bibliotekę](#library), dla której zbierane są sygnały telemetryczne
([trasy](#trace), [metryki](#metric), [logi](#log)). Zobacz [bibliotekę
instrumentowaną][instrumented library].

### Biblioteka instrumentacji (ang. _instrumentation library_) {#instrumentation-library}

Oznacza [bibliotekę](#library), która dostarcza instrumentację dla danej
[biblioteki instrumentowanej](#instrumented-library).
[Biblioteka instrumentowana](#instrumented-library) i
[biblioteka instrumentacji](#instrumentation-library) mogą być tą samą
[biblioteką](#library), jeśli ma wbudowaną instrumentację OpenTelemetry. Zobacz
[specyfikację biblioteki][spec-instrumentation-lib].

### JSON {#json}

Skrót od [JavaScript Object Notation][json].

### Etykieta (ang. _label_) {#label}

Termin używany wyłącznie w kontekście [metryk](#metric). Zobacz
[Metadane](#metadata).

### Język (ang. _language_) {#language}

Język programowania.

### Biblioteka (ang. _library_) {#library}

Specyficzna dla języka kolekcja zachowań wywoływanych przez interfejs.

### Log {#log}

Czasami używany w odniesieniu do zbioru [rekordów logów](#log-record). Może być
niejednoznaczny, ponieważ ludzie czasami używają [Log](#log) także w odniesieniu
do pojedynczego [rekordu logu](#log-record). Gdy możliwa jest niejednoznaczność,
użyj dodatkowych określeń, na przykład `rekord logu`. Zobacz [Log][].

### Rekord logu (ang. _log record_) {#log-record}

Zapis danych ze znacznikiem czasu i stopniem ważności. Może również zawierać
identyfikatory [trasy](#trace) i [odcinka](#span), gdy jest skorelowany z trasą.
Zobacz [rekord logu][log record].

### Metadane (ang. _metadata_) {#metadata}

Para klucz-wartość, na przykład `foo="bar"`, dodana do encji wytwarzającej
telemetrię. OpenTelemetry nazywa te pary [atrybutami](#attribute). Ponadto
[metryki](#metric) mają [wymiary](#dimension) i [etykiety](#label), a
[logi](#log) mają [pola](#field).

### Metryka (ang. _metric_) {#metric}

Rejestruje punkt danych — surowe pomiary lub wstępnie zdefiniowaną agregację —
jako szereg czasowy z [metadanymi](#metadata). Zobacz [Metryka][metric].

### OC {#oc}

Skrót od [OpenCensus](#opencensus).

### Backend obserwowalności (ang. _observability backend_) {#observability-backend}

Komponent platformy obserwowalności odpowiedzialny za odbieranie, przetwarzanie,
przechowywanie i wykonywanie zapytań na danych telemetrycznych. Przykłady
obejmują narzędzia otwartoźródłowe takie jak [Jaeger][] i [Prometheus][], a
także rozwiązania komercyjne. OpenTelemetry nie jest backendem obserwowalności.

### Frontend obserwowalności (ang. _observability frontend_) {#observability-frontend}

Komponent platformy obserwowalności dostarczający interfejsy użytkownika do
wizualizacji i analizy danych telemetrycznych. Często może być częścią backendu
obserwowalności, szczególnie w przypadku rozwiązań komercyjnych.

### OpAMP {#opamp}

Skrót od [Open Agent Management Protocol](/docs/collector/management/#opamp).

> **Pisownia**: Pisz OpAMP, nie `OPAMP` ani `opamp` w opisach lub instrukcjach.

### OpenCensus {#opencensus}

Poprzednik OpenTelemetry. Szczegóły w sekcji
[Historia](/docs/what-is-opentelemetry/#history).

### OpenTelemetry {#opentelemetry}

Projekt OpenTelemetry, powstały w wyniku [połączenia][merger] projektów
[OpenTracing](#opentracing) i [OpenCensus](#opencensus) &mdash; który jest
tematyką tej witryny &mdash; to zbiór [API](#api), [SDK](#sdk) i narzędzi,
których można użyć do [instrumentacji](/docs/concepts/instrumentation/),
generowania, [zbierania](/docs/concepts/components/#collector) i
[eksportowania](/docs/concepts/components/#exporters)
[danych telemetrycznych](/docs/concepts/signals/) takich jak [metryki](#metric),
[logi](#log) i [trasy](#trace).

> **Pisownia**: OpenTelemetry powinno być zawsze jednym słowem bez łącznika i
> pisane z wielkiej litery.

[merger]: /docs/what-is-opentelemetry/#history

### OpenTracing {#opentracing}

Poprzednik OpenTelemetry. Szczegóły w sekcji
[Historia](/docs/what-is-opentelemetry/#history).

### OT {#ot}

Skrót od [OpenTracing](#opentracing).

### OTel {#otel}

Skrót od [OpenTelemetry](/docs/what-is-opentelemetry/).

> **Pisownia**: Pisz OTel, nie `OTEL`.

### OTelCol {#otelcol}

Skrót od [OpenTelemetry Collector](#collector).

### OTEP {#otep}

Skrót od [OpenTelemetry Enhancement Proposal][].

> **Pisownia**: Pisz "OTEPy" w liczbie mnogiej. Nie pisz `OTep` ani `otep` w
> opisach.

[OpenTelemetry Enhancement Proposal]:
  https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/README.md

### OTLP {#otlp}

Skrót od [OpenTelemetry Protocol](/docs/specs/otlp/).

### OTTL

Skrót od
[OpenTelemetry Transformation Language](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/README.md).

### Propagatory (ang. _propagators_) {#propagators}

Służą do serializacji i deserializacji określonych części danych
telemetrycznych, takich jak kontekst odcinka i [bagaż](#baggage) w
[odcinkach](#span). Zobacz [Propagatory][propagators].

### Proto {#proto}

Niezależne od języka typy interfejsów. Zobacz [opentelemetry-proto][].

### Odbiornik (ang. _receiver_) {#receiver}

Termin używany przez [Kolektor](/docs/collector/configuration/#receivers) do
określenia sposobu odbierania danych telemetrycznych. Odbiorniki mogą działać w
trybie wysyłania (ang. _push_) lub udostępniania (ang. _pull_). Zobacz [Receiver][].

### Żądanie (ang. _request_) {#request}

Zobacz [Trasowanie rozproszone](#distributed-tracing).

### Zasób (ang. _resource_) {#resource}

Zbiór [encji](#entity) lub [atrybutów](#attribute) identyfikujących lub
opisujących obiekt fizyczny lub logiczny wytwarzający telemetrię.

### REST {#rest}

Skrót od [Representational State Transfer][rest].

### RPC {#rpc}

Skrót od [Remote Procedure Call][rpc].

### Próbkowanie (ang. _sampling_) {#sampling}

Mechanizm kontroli ilości eksportowanych danych. Najczęściej używany ze
[źródłem danych](#data-source) typu [trasa](#trace). Zobacz
[Próbkowanie][sampling].

### SDK {#sdk}

Skrót od Software Development Kit. Oznacza SDK telemetrii —
[bibliotekę](#library) implementującą API OpenTelemetry.

### Konwencje semantyczne (ang. _semantic conventions_) {#semantic-conventions}

Definiują standardowe nazwy i wartości [metadanych](#metadata) w celu
dostarczenia danych telemetrycznych niezależnych od dostawcy.

### Usługa (ang. _service_) {#service}

Komponent [aplikacji](#application). Zazwyczaj wdraża się wiele instancji
[usługi](#service) dla wysokiej dostępności i skalowalności. [Usługa](#service)
może być wdrożona w wielu lokalizacjach.

### Sygnał (ang. _signal_) {#signal}

Sygnałem jest [trasa](#trace), [metryka](#metric) lub [log](#log). Zobacz
[Sygnały][signals].

### Odcinek (ang. _span_) {#span}

Reprezentuje pojedynczą operację w ramach [trasy](#trace). Zobacz
[Odcinek][span].

### Powiązanie między odcinkami (ang. _span link_) {#span-link}

Powiązanie między odcinkami to powiązanie między przyczynowo związanymi
odcinkami. Szczegóły w
[Linkach między odcinkami](/docs/specs/otel/overview#links-between-spans) oraz
[Określaniu linków](/docs/specs/otel/trace/api#specifying-links).

### Specyfikacja (ang. _specification_) {#specification}

Opisuje wymagania i oczekiwania międzyjęzykowe dla wszystkich implementacji.
Zobacz [Specyfikacja][specification].

### Status {#status}

Wynik operacji. Zazwyczaj używany do wskazania, czy wystąpił błąd. Zobacz
[Status][].

### Tag {#tag}

Zobacz [Metadane](#metadata).

### Trasa (ang. _trace_) {#trace}

[DAG](#dag) [odcinków](#span), gdzie krawędzie między [odcinkami](#span) są
zdefiniowane jako relacja rodzic-dziecko. Zobacz [Trasy][traces].

### Traser (ang. _tracer_) {#tracer}

Odpowiedzialny za tworzenie [odcinków](#span). Zobacz [Tracer][].

### Transakcja (ang. _transaction_) {#transaction}

Zobacz [Trasowanie rozproszone](#distributed-tracing).

### zPages {#zpages}

Alternatywa wewnątrzprocesowa dla zewnętrznych Eksporterów. Po dołączeniu
zbierają i agregują informacje o trasowaniu i metrykach w tle; dane te są
serwowane na stronach internetowych na żądanie. Zobacz [zPages][].

[attribute]: /docs/specs/otel/common/#attributes
[baggage]: /docs/specs/otel/baggage/api/
[context propagation]: /docs/specs/otel/overview#context-propagation
[dag]: https://en.wikipedia.org/wiki/Directed_acyclic_graph
[distributed tracing]: ../signals/traces/
[distributions]: ../distributions/
[field]: /docs/specs/otel/logs/data-model#field-kinds
[http]: https://en.wikipedia.org/wiki/Hypertext_Transfer_Protocol
[instrumented library]: /docs/specs/otel/glossary/#instrumented-library
[Jaeger]: https://www.jaegertracing.io/
[json]: https://en.wikipedia.org/wiki/JSON
[log record]: /docs/specs/otel/glossary#log-record
[log]: /docs/concepts/signals/logs/
[metric]: ../signals/metrics/
[opentelemetry-proto]: https://github.com/open-telemetry/opentelemetry-proto
[propagators]: /docs/specs/otel/context/api-propagators/
[Prometheus]: https://prometheus.io/
[receiver]: /docs/collector/configuration/#receivers
[rest]: https://en.wikipedia.org/wiki/Representational_state_transfer
[rpc]: https://en.wikipedia.org/wiki/Remote_procedure_call
[sampling]: /docs/specs/otel/trace/sdk#sampling
[signals]: ../signals/
[span]: /docs/specs/otel/trace/api#span
[spec-instrumentation-lib]: /docs/specs/otel/glossary/#instrumentation-library
[specification]: ../components/#specification
[status]: /docs/specs/otel/trace/api#set-status
[tracer]: /docs/specs/otel/trace/api#tracer
[traces]: /docs/specs/otel/overview#traces
[zpages]:
  https://github.com/open-telemetry/opentelemetry-specification/blob/main/development/trace/zpages.md
