---
title: Solución de problemas de la instrumentación automática de Python
linkTitle: Solución de problemas
weight: 40
default_lang_commit: 3a34fa2951b7a50040993c17567dbdee06309197
cSpell:ignore: ASGI gunicorn uvicorn
---

## Problemas de instalación {#installation-issues}

### Fallo en la instalación del paquete de Python {#python-package-installation-failure}

La instalación de los paquetes de Python requiere `gcc` y `gcc-c++`, que quizá
debas instalar si ejecutas una versión reducida de Linux, como CentOS.

<!-- markdownlint-disable blanks-around-fences -->

{{< tabpane text=true >}} {{% tab "CentOS" %}}

```sh
yum -y install python3-devel
yum -y install gcc-c++
```

{{% /tab %}} {{% tab "Debian/Ubuntu" %}}

```sh
apt install -y python3-dev
apt install -y build-essential
```

{{% /tab %}} {{% tab "Alpine" %}}

```sh
apk add python3-dev
apk add build-base
```

{{% /tab %}} {{< /tabpane >}}

{#bootstrap-using-uv}

### Bootstrap con uv

Ejecutar `opentelemetry-bootstrap -a install` al usar el gestor de paquetes
[uv](https://docs.astral.sh/uv/) puede producir configuraciones de dependencias
erróneas o inesperadas.

En su lugar, puedes generar los requisitos de OpenTelemetry de forma dinámica e
instalarlos con `uv`.

Primero, instala los paquetes adecuados (o agrégalos al archivo de tu proyecto y
ejecuta `uv sync`):

```sh
uv add opentelemetry-distro opentelemetry-exporter-otlp
```

Ahora puedes instalar la instrumentación automática:

```sh
uv run opentelemetry-bootstrap -a requirements | uv add --requirement -
```

Finalmente, usa `uv run` para iniciar tu aplicación (consulta
[Configuración del agente](/docs/zero-code/python/#configuring-the-agent)):

```sh
uv run opentelemetry-instrument python myapp.py
```

Ten en cuenta que debes reinstalar la instrumentación automática cada vez que
ejecutes `uv sync` o actualices paquetes existentes. Por ello, se recomienda
incluir la instalación como parte de tu pipeline de compilación.

## Problemas de instrumentación {#instrumentation-issues}

### El modo de depuración de Flask con recargador interrumpe la instrumentación {#flask-debug-mode-with-reloader-breaks-instrumentation}

El modo de depuración se puede habilitar en la aplicación Flask de esta forma:

```python
if __name__ == "__main__":
    app.run(port=8082, debug=True)
```

El modo de depuración puede impedir que la instrumentación se ejecute porque
habilita un recargador (reloader). Para ejecutar la instrumentación con el modo
de depuración habilitado, establece la opción `use_reloader` en `False`:

```python
if __name__ == "__main__":
    app.run(port=8082, debug=True, use_reloader=False)
```

### Problemas con servidores pre-fork {#pre-fork-server-issues}

Un servidor pre-fork, como Gunicorn con varios workers, podría ejecutarse así:

```sh
gunicorn myapp.main:app --workers 4
```

Sin embargo, especificar más de un `--workers` puede interrumpir la generación
de métricas cuando se aplica la instrumentación automática. Esto se debe a que
el forking, es decir, la creación de procesos worker/hijo, genera
inconsistencias entre cada proceso hijo en los hilos en segundo plano y en los
locks que asumen los componentes clave del SDK de OpenTelemetry. En concreto,
`PeriodicExportingMetricReader` crea su propio hilo para enviar datos
periódicamente al exportador. Consulta también los issues
[#2767](https://github.com/open-telemetry/opentelemetry-python/issues/2767) y
[#3307](https://github.com/open-telemetry/opentelemetry-python/issues/3307#issuecomment-1579101152).
Después del fork, cada hijo busca en memoria un objeto de hilo que en realidad
no se está ejecutando, y es posible que los locks originales no se liberen en
cada hijo. Consulta también los forks y deadlocks descritos en
[Python issue 6721](https://bugs.python.org/issue6721).

#### Soluciones alternativas {#workarounds}

Inicializar OpenTelemetry después de que el servidor haga el fork es la solución
alternativa preferida. Así, cada worker tiene sus propios componentes del SDK y
su propio recurso, lo que evita hilos en segundo plano y locks compartidos, y da
a cada escritor de métricas una identidad de recurso distinta.

Con el SDK de OpenTelemetry Python 1.44.0 o posterior, el SDK genera
automáticamente un atributo de recurso `service.instance.id` único para cada
proceso de Python y lo regenera, junto con otros atributos de recurso
configurados que dependen del proceso, en los procesos hijos creados con fork.
Esto da a cada worker una identidad de flujo de métricas distinta sin necesidad
de habilitar el detector de recursos de proceso opcional. No restaura los hilos
en segundo plano heredados ni resuelve los locks; inicializa el SDK después del
fork para evitar esos problemas. Evita configurar un único `service.instance.id`
compartido para varios workers; se espera que los productores de métricas sigan
el
[principio de escritor único](/docs/specs/otel/metrics/data-model/#single-writer).

Existen algunas soluciones alternativas para servidores pre-fork con
OpenTelemetry. La siguiente tabla resume el soporte actual de exportación de
señales de las distintas pilas de gateways de servidor web auto-instrumentadas
que se han iniciado con pre-fork y varios workers. Más abajo encontrarás más
detalles y opciones:

| Pila con varios workers  | Trazas | Métricas | Logs |
| ------------------------ | ------ | -------- | ---- |
| Uvicorn                  | x      |          | x    |
| Gunicorn                 | x      |          | x    |
| Gunicorn + UvicornWorker | x      | x        | x    |

##### Desplegar con Gunicorn y UvicornWorker {#deploy-with-gunicorn-and-uvicornworker}

Para auto-instrumentar un servidor con varios workers, se recomienda desplegarlo
con Gunicorn y `uvicorn.workers.UvicornWorker` si es una aplicación ASGI
(Asynchronous Server Gateway Interface) (FastAPI, Starlette, etc.). La clase
UvicornWorker está diseñada específicamente para manejar forks preservando los
procesos e hilos en segundo plano. Por ejemplo:

```sh
opentelemetry-instrument gunicorn \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  myapp.main:app
```

##### Usar la auto-instrumentación programática {#use-programmatic-auto-instrumentation}

Inicializa OpenTelemetry dentro del proceso worker con la
[auto-instrumentación programática](https://github.com/open-telemetry/opentelemetry-python-contrib/blob/main/opentelemetry-instrumentation/README.rst#programmatic-auto-instrumentation)
después del fork del servidor, en lugar de usar `opentelemetry-instrument`. Por
ejemplo:

```python
from opentelemetry.instrumentation.auto_instrumentation import initialize
initialize()

from your_app import app
```

Si usas FastAPI, ten en cuenta que `initialize()` debe llamarse antes de
importar `FastAPI` por la forma en que se parchea la instrumentación. Por
ejemplo:

```python
from opentelemetry.instrumentation.auto_instrumentation import initialize
initialize()

from fastapi import FastAPI

app = FastAPI()

@app.get("/")
async def root():
    return {"message": "Hello World"}
```

Luego, ejecuta el servidor con:

```sh
uvicorn main:app --workers 2
```

##### Usar el post-fork de Gunicorn para la auto-instrumentación programática {#use-gunicorn-post-fork-for-programmatic-auto-instrumentation}

Si usas Gunicorn, puedes inicializar OpenTelemetry con la
[auto-instrumentación programática](https://github.com/open-telemetry/opentelemetry-python-contrib/blob/main/opentelemetry-instrumentation/README.rst#programmatic-auto-instrumentation)
como parte de tus hooks post-fork, en lugar de usar `opentelemetry-instrument`.
Por ejemplo, en un archivo `gunicorn_config.py` que esté junto a `your_app.py`:

```python
from opentelemetry.instrumentation.auto_instrumentation import initialize

def post_fork(server, worker):
    initialize()
```

Luego, ejecuta con:

```sh
gunicorn --config gunicorn_config.py --workers=2 your_app:app
```

##### Usar Prometheus con OTLP directo {#use-prometheus-with-direct-otlp}

Considera usar una versión reciente de
[Prometheus](/docs/languages/python/exporters/#prometheus-setup) para recibir
métricas OTLP directamente. Configura un `PeriodicExportingMetricReader` y un
worker OTLP por proceso para enviar los datos al servidor de Prometheus.
Recomendamos _no_ usar `PrometheusMetricReader` con forking; consulta el issue
[#3747](https://github.com/open-telemetry/opentelemetry-python/issues/3747).

##### Usar un solo worker {#use-a-single-worker}

Como alternativa, usa un solo worker en pre-fork con instrumentación sin código:

```sh
opentelemetry-instrument gunicorn your_app:app --workers 1
```

## Problemas de conectividad {#connectivity-issues}

### Conectividad gRPC {#grpc-connectivity}

Para depurar problemas de conectividad de gRPC en Python, establece las
siguientes variables de entorno de depuración de gRPC:

```sh
export GRPC_VERBOSITY=debug
export GRPC_TRACE=http,call_error,connectivity_state
opentelemetry-instrument python YOUR_APP.py
```
