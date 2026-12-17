{{/* #13157. Emits the first argument when semconv registry v1 is mounted, and
     otherwise the second, if any. Remove once both the website and the imported
     spec use v2. */ -}}
{{- if hugo.Sites.Default.GetPage "/docs/specs/semconv/registry/attributes/" -}}
  {{- .Get 0 -}}
{{- else -}}
  {{- .Get 1 -}}
{{- end -}}
