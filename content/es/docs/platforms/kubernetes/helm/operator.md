---
title: Helm chart del Operador de OpenTelemetry
linkTitle: Helm chart del Operador
cSpell:ignore: autofirmado
default_lang_commit: bb3612a594cc1bbb36c720f8db9b3c46b655035b
---

## Introducción {#introduction}

El [Operador de OpenTelemetry](/docs/platforms/kubernetes/operator) es un
operador de Kubernetes que gestiona los
[Collectors de OpenTelemetry](/docs/collector) y la autoinstrumentación de las
cargas de trabajo. Una de las formas de instalar el Operador de OpenTelemetry es
mediante la
[Helm chart del Operador de OpenTelemetry](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-operator).

Para el uso detallado del Operador de OpenTelemetry, visita su
[documentación](/docs/platforms/kubernetes/operator).

### Instalar la chart {#installing-the-chart}

Para instalar la chart con el nombre del release `my-opentelemetry-operator`,
ejecuta los siguientes comandos:

```shell
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
```

```shell
helm install my-opentelemetry-operator open-telemetry/opentelemetry-operator \
  --set "manager.collectorImage.repository=otel/opentelemetry-collector-k8s" \
  --set admissionWebhooks.certManager.enabled=false \
  --set admissionWebhooks.autoGenerateCert.enabled=true
```

Esto instalará un Operador de OpenTelemetry con un certificado autofirmado y un
secreto.

### Configuración {#configuration}

El `values.yaml` por defecto de la Helm chart del Operador está listo para ser
instalado, pero espera que Cert Manager esté ya presente en el clúster.

En Kubernetes, para que el servidor de API se comunique con el componente
webhook, el webhook requiere que el servidor de API se configure para confiar en
el certificado TLS. Hay diferentes maneras en las que puedes generar o
configurar el certificado TLS requerido.

- La forma más fácil y el método por defecto es instalar el
  [cert-manager](https://cert-manager.io/docs/) y configurar
  `admissionWebhooks.certManager.enabled` en `true`. De esta forma, cert-manager
  generará un certificado autofirmado. Revisa
  [instalación de cert-manager](https://cert-manager.io/docs/installation/kubernetes/)
  para más detalle.
- Puedes brindar tu propio Issuer configurando el valor
  `admissionWebhooks.certManager.issuerRef`. Necesitarás especificar el tipo
  `kind` (Issuer o ClusterIssuer) y el nombre `name`. Nota que este método
  también requiere la instalación de cert-manager.
- Puedes usar un certificado autofirmado generado automáticamente configurando
  `admissionWebhooks.certManager.enabled` en `false` y
  `admissionWebhooks.autoGenerateCert.enabled` en `true`. Helm creará un
  certificado autofirmado y un secreto por ti.
- Puedes usar tu propio certificado autofirmado configurando ambos
  `admissionWebhooks.certManager.enabled` y
  `admissionWebhooks.autoGenerateCert.enabled` en `false`. Debes rellenar los
  valores necesarios en `admissionWebhooks.cert_file`,
  `admissionWebhooks.key_file`, y `admissionWebhooks.ca_file`.
- Puedes cargar tus webhooks y certificados personalizados deshabilitando
  `.Values.admissionWebhooks.create` y `admissionWebhooks.certManager.enabled`
  mientras configuras el nombre del secreto de tu certificado personalizado en
  `admissionWebhooks.secretName`.
- Puedes deshabilitar por completo los webhooks deshabilitando
  `.Values.admissionWebhooks.create` y configurando el valor de la variable de
  entorno `.Values.manager.env.ENABLE_WEBHOOKS` en `false`.

Todas las opciones de configuración (con comentarios) disponibles en la chart
pueden visualizarse en su
[archivo values.yaml](https://github.com/open-telemetry/opentelemetry-helm-charts/blob/main/charts/opentelemetry-operator/values.yaml).
