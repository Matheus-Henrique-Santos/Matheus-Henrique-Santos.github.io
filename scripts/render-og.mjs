// Gera public/og.png (1200×630), a imagem de pré-visualização que LinkedIn,
// WhatsApp e X mostram ao compartilhar o site. Fica versionada, como os
// diagramas: o build não depende de navegador. Uso: node scripts/render-og.mjs
import { chromium } from '@playwright/test';

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; font-family: ui-sans-serif, system-ui, "DejaVu Sans", sans-serif;
         background: #0b1f1d; color: #f4f4f5; padding: 80px 88px; display: flex; flex-direction: column; }
  .marca { width: 72px; height: 8px; background: #2dd4bf; border-radius: 4px; }
  h1 { margin-top: 40px; font-size: 76px; letter-spacing: -2px; line-height: 1; }
  .papel { margin-top: 22px; font-size: 34px; color: #99f6e4; }
  .stack { margin-top: 48px; display: flex; flex-wrap: wrap; gap: 14px; }
  .stack span { font-size: 26px; padding: 10px 20px; border: 2px solid #134e4a; border-radius: 999px; color: #e4e4e7; }
  .url { margin-top: auto; font-size: 26px; color: #a1a1aa; }
</style></head><body>
  <div class="marca"></div>
  <h1>Matheus Henrique</h1>
  <p class="papel">Desenvolvedor back-end · Back-end developer</p>
  <div class="stack"><span>Laravel / PHP</span><span>Java · Spring Boot</span><span>Go</span><span>Clojure</span><span>TypeScript</span></div>
  <p class="url">matheus-henrique-santos.github.io</p>
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.screenshot({ path: 'public/og.png', type: 'png' });
  console.log('public/og.png');
} finally {
  await browser.close();
}
