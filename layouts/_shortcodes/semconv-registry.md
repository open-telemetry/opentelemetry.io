{{/* #13157. Emits the given semconv registry v2 path, such as
     `service/#service.name`, or its v1 equivalent while v1 is mounted. Once both
     the website and the imported spec use v2, replace each call by its argument
     and remove this file. */ -}}
{{- $path := .Get 0 -}}
{{- if hugo.Sites.Default.GetPage "/docs/specs/semconv/registry/attributes/" -}}
  {{- $path = printf "attributes/%s" $path -}}
  {{- $path = replaceRE `^attributes/([^/]+)/entities/` "entities/$1/" $path -}}
  {{- $path = replaceRE `([^/]+)/#attributes$` "$1/#$1-attributes" $path -}}
  {{- $path = replaceRE `[._]` "-" $path -}}
{{- end -}}
{{- $path -}}
