#!/usr/bin/env bash
# Pré-renderiza os diagramas Mermaid em SVG versionado (o site não carrega Mermaid
# no navegador: zero JS).
#   diagrams/<nome>.mmd    → public/diagramas/<nome>.svg    (português)
#   diagrams/en/<nome>.mmd → public/diagramas/en/<nome>.svg (inglês)
# Todo diagrama em português precisa do par em inglês (e vice-versa).
# Uso: scripts/render-diagrams.sh [pt|en]   (sem argumento: os dois idiomas)
set -euo pipefail
cd "$(dirname "$0")/.."

faltando=0
for fonte in diagrams/*.mmd; do
  nome=$(basename "$fonte")
  [[ -f "diagrams/en/$nome" ]] || { echo "falta diagrams/en/$nome (par em inglês de $fonte)" >&2; faltando=1; }
done
for fonte in diagrams/en/*.mmd; do
  nome=$(basename "$fonte")
  [[ -f "diagrams/$nome" ]] || { echo "falta diagrams/$nome (par em português de $fonte)" >&2; faltando=1; }
done
[[ $faltando -eq 0 ]] || exit 1

if command -v mmdc >/dev/null; then mmdc=(mmdc); else mmdc=(npx --yes @mermaid-js/mermaid-cli@11.16.0); fi

renderiza() { # <pasta de fontes> <pasta de saída>
  mkdir -p "$2"
  for fonte in "$1"/*.mmd; do
    nome=$(basename "$fonte" .mmd)
    "${mmdc[@]}" -q -c diagrams/mermaid.config.json -b white -i "$fonte" -o "$2/$nome.svg"
    echo "$2/$nome.svg"
  done
}

case "${1:-todos}" in
  pt) renderiza diagrams public/diagramas ;;
  en) renderiza diagrams/en public/diagramas/en ;;
  todos) renderiza diagrams public/diagramas; renderiza diagrams/en public/diagramas/en ;;
  *) echo "uso: $0 [pt|en]" >&2; exit 2 ;;
esac
