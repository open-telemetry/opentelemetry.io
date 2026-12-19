---
title: Browser
aliases: [/docs/js/getting_started/browser]
description: Learn how to add OpenTelemetry to your browser app
weight: 20
---

{{% include browser-instrumentation-warning.md %}}

This guide sends a document-load span from a browser to a local
[OpenTelemetry Collector](/docs/collector/install/). You need
[Node.js](https://nodejs.org/en/download/) and the Collector installed locally.

## Start the Collector

Save this file as `collector.yaml`. The OTLP receiver accepts HTTP requests from
the local app origin, and the debug exporter prints received spans.

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: 127.0.0.1:4318
        cors:
          allowed_origins: ['http://127.0.0.1:1234']
exporters:
  debug:
    verbosity: detailed
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
```

Run the Collector (`otelcol`, or `otelcol-contrib` depending on your
installation):

```sh
otelcol --config=collector.yaml
```

## Create the browser app

Leave the Collector running. In a second terminal and a separate directory,
install `@opentelemetry/api`, the Browser SDK, the browser instrumentations
package, and `esbuild`:

```sh
npm init -y
npm install @opentelemetry/api @opentelemetry/browser-sdk @opentelemetry/browser-instrumentation
npm install --save-dev esbuild
```

Save this file as `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>OpenTelemetry Browser example</title>
  </head>
  <body>
    <h1>OpenTelemetry Browser example</h1>
    <script type="module" src="/bundle.js"></script>
  </body>
</html>
```

Save this file as `main.js`. `quickStartBrowserSdk` configures W3C trace context
propagation, registers `DocumentLoadInstrumentation`, and exports spans to
`/v1/traces` under `exportUrl`.

```js
import { quickStartBrowserSdk } from '@opentelemetry/browser-sdk';
import { DocumentLoadInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/document-load';

quickStartBrowserSdk({
  serviceName: 'browser-example',
  exportUrl: 'http://127.0.0.1:4318',
  instrumentations: [new DocumentLoadInstrumentation()],
});
```

## Check the span

Build and serve the app:

```sh
npx esbuild main.js --bundle --format=esm --outfile=bundle.js --servedir=. --serve=127.0.0.1:1234
```

Open `http://127.0.0.1:1234` in a browser (use `127.0.0.1`, not `localhost`, to
match `allowed_origins`). The batch processor flushes after a few seconds, or
when you reload or leave the page. Look for a span named `documentLoad` with
resource attribute `service.name` set to `browser-example` and a `url.full`
attribute in the Collector terminal output.

## Join the server trace

For a server-rendered page, add a `<meta name="traceparent">` tag inside
`<head>` and set `content` on each request from the active server span using the
W3C [`traceparent`](https://www.w3.org/TR/trace-context/#traceparent-header)
format. Include a `<meta name="tracestate">` tag as well if your trace carries
vendor state.

```html
<meta
  name="traceparent"
  content="00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
/>
```

`DocumentLoadInstrumentation` reads those meta tags with the configured
propagator, so the `documentLoad` span keeps the server's trace ID and uses the
server span as its parent. To test this locally, paste the sample tag into
`<head>` in `index.html`, reload the page, and confirm the new `documentLoad`
span reports trace ID `4bf92f3577b34da6a3ce929d0e0e4736` and parent span ID
`00f067aa0ba902b7`.

## Next steps

For additional instrumentations, Web Vitals, SDK options, and session
correlation, see [OpenTelemetry for Web](/docs/platforms/client-apps/web/). That
guide also uses log-emitting instrumentations, so add a `logs` pipeline to
`collector.yaml` when you enable them. When serving your app over HTTPS, use an
HTTPS telemetry endpoint and
[configure the receiver's CORS settings](/docs/languages/js/exporters/#configure-cors-headers).
