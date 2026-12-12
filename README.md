# Portfólio — Matheus Henrique

Site pessoal publicado em **https://matheus-henrique-santos.github.io**: quem sou, os projetos (produtos em Laravel, linha fintech em Java/Clojure/Go e serviços reutilizáveis com API) e a stack.

- [Astro](https://astro.build) estático + Tailwind CSS 4, sem JavaScript no cliente.
- Os projetos vêm de `src/data/projects.json`, validados por schema (`src/content.config.ts`): campo faltando quebra o build.
- Português nas rotas da raiz e inglês sob `/en` (`/en/projects`, `/en/ecosystem`, `/en/stack`, `/en/projects/<id>`). As páginas são componentes em `src/views/` que recebem o idioma; rotas e textos de interface ficam em `src/i18n.ts`, e cada página aponta para o par no outro idioma (seletor no cabeçalho e `hreflang`). O texto em inglês de cada projeto fica no campo `en` do `projects.json`, obrigatório no schema.
- Estudos de caso em `src/content/cases/<id>.md`, com a versão em inglês em `src/content/cases-en/<id>.md` (o build falha se faltar o par) (problema, solução, arquitetura, decisões em 5 linhas, testes e como rodar), publicados em `/projetos/<id>`. Os diagramas são Mermaid em `diagrams/*.mmd` (inglês em `diagrams/en/*.mmd`, um par para cada), pré-renderizados para `public/diagramas/*.svg` e `public/diagramas/en/*.svg` com `npm run diagrams` (o site não carrega JavaScript); o schema recusa diagrama do idioma errado.
- SEO e compartilhamento: `sitemap-index.xml` gerado no build (`@astrojs/sitemap`) com o par PT/EN de cada página, `robots.txt` apontando o sitemap, `og:url`/`og:image`/`twitter:card` em toda página indexável e a imagem `public/og.png` (1200×630, gerada com `npm run og`); a 404 é bilíngue e `noindex`.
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
