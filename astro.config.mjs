import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { alternates } from './src/i18n.ts';

const SITE = 'https://matheus-henrique-santos.github.io';

export default defineConfig({
  site: SITE,
  trailingSlash: 'ignore',
  // sitemap-index.xml + sitemap-0.xml; cada página leva o par PT/EN (xhtml:link
  // hreflang) da mesma tabela de rotas do <head>, já que os caminhos diferem
  // (/projetos/ ↔ /en/projects/).
  integrations: [
    sitemap({
      serialize(item) {
        const par = alternates(new URL(item.url).pathname);
        if (par) {
          item.links = [
            { lang: 'pt-BR', url: new URL(par.pt, SITE).href },
            { lang: 'en', url: new URL(par.en, SITE).href },
            { lang: 'x-default', url: new URL(par.pt, SITE).href },
          ];
        }
        return item;
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
