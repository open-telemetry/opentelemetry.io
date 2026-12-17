{{/* #13157. Use the v2 suffix, with an optional explicit v1 suffix.
     Remove once both the website and the imported spec use v2. */ -}}
{{- $root := "/docs/specs/semconv/registry/" -}}
{{- $path := .Get 0 -}}
{{- if hugo.Sites.Default.GetPage (print $root "attributes/") -}}
  {{- $path = .Get 1 | default (print "attributes/" $path) -}}
{{- end -}}
{{- print $root $path -}}
