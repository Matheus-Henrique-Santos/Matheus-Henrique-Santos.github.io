# Portfólio — Matheus Henrique

Site pessoal publicado em **https://matheus-henrique-santos.github.io**: quem sou, os projetos (produtos em Laravel, linha fintech em Java/Clojure/Go e serviços reutilizáveis com API) e a stack.

- [Astro](https://astro.build) estático + Tailwind CSS 4, sem JavaScript no cliente.
- Os projetos vêm de `src/data/projects.json`, validados por schema (`src/content.config.ts`): campo faltando quebra o build.
- Deploy pelo GitHub Actions (`.github/workflows/deploy.yml`) a cada push na `main`.

## Rodar localmente

Requer Node 24 (ou 22.23+).

```bash
npm ci
npm run dev      # http://localhost:4321
npm run check    # tipos + schema dos projetos
npm run build    # gera dist/
```

No Windows (PowerShell) os comandos são os mesmos.

## Licença

MIT
