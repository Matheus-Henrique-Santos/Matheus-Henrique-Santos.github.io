#!/usr/bin/env bash
# Pré-renderiza os diagramas Mermaid de diagrams/*.mmd em public/diagramas/*.svg.
# Os SVG ficam versionados: o site não carrega Mermaid no navegador (zero JS).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p public/diagramas
if command -v mmdc >/dev/null; then mmdc=(mmdc); else mmdc=(npx --yes @mermaid-js/mermaid-cli@11.16.0); fi
for fonte in diagrams/*.mmd; do
  nome=$(basename "$fonte" .mmd)
  "${mmdc[@]}" -q -c diagrams/mermaid.config.json -b white -i "$fonte" -o "public/diagramas/$nome.svg"
  echo "public/diagramas/$nome.svg"
done
