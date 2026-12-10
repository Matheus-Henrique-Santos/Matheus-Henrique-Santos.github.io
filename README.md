# Portfólio — Matheus Henrique

Site pessoal publicado em **https://matheus-henrique-santos.github.io**: quem sou, os projetos (produtos em Laravel, linha fintech em Java/Clojure/Go e serviços reutilizáveis com API) e a stack.

- [Astro](https://astro.build) estático + Tailwind CSS 4, sem JavaScript no cliente.
- Os projetos vêm de `src/data/projects.json`, validados por schema (`src/content.config.ts`): campo faltando quebra o build.
- Estudos de caso em `src/content/cases/<id>.md` (problema, solução, arquitetura, decisões em 5 linhas, testes e como rodar), publicados em `/projetos/<id>`. Os diagramas são Mermaid em `diagrams/*.mmd`, pré-renderizados para `public/diagramas/*.svg` com `./scripts/render-diagrams.sh` (o site não carrega JavaScript).
- Deploy pelo GitHub Actions (`.github/workflows/deploy.yml`) a cada push na `main`, só depois de passar: `astro check`, links internos, Lighthouse ≥ 95 nas quatro categorias e Playwright em celular (claro e escuro) e desktop sem rolagem lateral — screenshots e relatórios ficam como artefato do CI.

## Rodar localmente

Requer Node 24 (ou 22.23+).

```bash
npm ci
npm run dev      # http://localhost:4321
npm run check    # tipos + schema dos projetos
npm run build    # gera dist/
npm run links    # links internos do dist/
npm run e2e      # Playwright (sobe o preview sozinho)
```

No Windows (PowerShell) os comandos são os mesmos.

## Licença

MIT
