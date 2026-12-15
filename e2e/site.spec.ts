import { expect, test } from '@playwright/test';

const paginas = [
  { rota: '/', titulo: 'Matheus Henrique' },
  { rota: '/projetos', titulo: 'Projetos' },
  { rota: '/stack', titulo: 'Stack' },
  { rota: '/ecossistema', titulo: 'Ecossistema' },
];

for (const { rota, titulo } of paginas) {
  test(`${rota} abre, tem título e cabe na tela sem rolagem lateral`, async ({ page }, info) => {
    const resposta = await page.goto(rota);
    expect(resposta?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `screenshots/${info.project.name}${rota === '/' ? '-inicio' : rota.replace('/', '-')}.png`, fullPage: true });
  });
}

test('lista os 10 projetos com links de código e CI', async ({ page }) => {
  await page.goto('/projetos');
  await expect(page.getByRole('article')).toHaveCount(10);
  const codigo = page.getByRole('link', { name: /^Código de / });
  await expect(codigo).toHaveCount(10);
  await expect(codigo.first()).toHaveAttribute('href', /^https:\/\/github\.com\/Matheus-Henrique-Santos\//);
});

test('endereço inexistente responde 404 com volta ao início', async ({ page }) => {
  const resposta = await page.goto('/nao-existe');
  expect(resposta?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
});

const estudos = [
  'torque', 'controlador-agendas', 'super-gestao', 'meus-gastos', 'ecommerce',
  'ledger-api', 'pix-brcode', 'doc-forge', 'notifica-api', 'agenda-api',
];

test('cada projeto com estudo de caso tem o link no card', async ({ page }) => {
  await page.goto('/projetos');
  const links = page.getByRole('link', { name: /^Estudo de caso de / });
  await expect(links).toHaveCount(estudos.length);
  for (const slug of estudos) await expect(page.locator(`a[href="/projetos/${slug}/"]`)).toHaveCount(1);
});

for (const slug of estudos) {
  test(`estudo de caso ${slug} abre com todas as seções, diagrama e sem rolagem lateral`, async ({ page }, info) => {
    const resposta = await page.goto(`/projetos/${slug}`);
    expect(resposta?.status()).toBe(200);
    for (const secao of ['Problema', 'Solução', 'Arquitetura', 'Decisões em 5 linhas', 'Testes e CI', 'Como rodar']) {
      await expect(page.getByRole('heading', { level: 2, name: secao })).toBeVisible();
    }
    await expect(page.locator('#decisoes + ol > li')).toHaveCount(5);
    const diagrama = page.locator('figure img');
    await expect(diagrama).toHaveAttribute('alt', /.{60,}/);
    await expect(diagrama).toHaveAttribute('src', `/diagramas/${slug}.svg`);
    await diagrama.scrollIntoViewIfNeeded();
    await expect.poll(() => diagrama.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.getByRole('link', { name: 'Código no GitHub' })).toHaveAttribute('href', /^https:\/\/github\.com\/Matheus-Henrique-Santos\//);
    await expect(page.locator('pre code').first()).toContainText('./dev.sh');
    // Trilha como lista ordenada, com a página atual marcada; comandos sem rolagem lateral escondida.
    const trilha = page.getByRole('navigation', { name: 'Trilha' });
    await expect(trilha.locator('ol > li')).toHaveCount(2);
    await expect(trilha.locator('li[aria-current="page"]')).toHaveCount(1);
    for (const pre of await page.locator('pre').all()) {
      expect(await pre.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    }
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `screenshots/${info.project.name}-caso-${slug}.png`, fullPage: true });
  });
}

test('ecossistema mostra o diagrama e liga cada produto e serviço ao seu estudo de caso', async ({ page }) => {
  await page.goto('/ecossistema');
  const diagrama = page.locator('figure img');
  await expect(diagrama).toHaveAttribute('alt', /.{60,}/);
  await diagrama.scrollIntoViewIfNeeded();
  await expect.poll(() => diagrama.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  for (const slug of ['torque', 'controlador-agendas', 'meus-gastos', 'agenda-api', 'notifica-api', 'doc-forge']) {
    await expect(page.locator(`main a[href="/projetos/${slug}/"]`).first()).toBeVisible();
  }
});

test('ecossistema mostra o controlador_agendas usando o notifica-api nas duas línguas', async ({ page }) => {
  for (const [rota, prova, alt] of [
    ['/ecossistema/', 'Com NOTIFY_DRIVER=notifica-api', /controlador_agendas usa a agenda-api e envia lembretes.*notifica-api/],
    ['/en/ecosystem/', 'With NOTIFY_DRIVER=notifica-api', /controlador_agendas uses agenda-api and sends reminders.*notifica-api/],
  ] as const) {
    await page.goto(rota);
    await expect(page.locator('section[aria-labelledby="prova-clinica"]')).toContainText(prova);
    await expect(page.locator('figure img')).toHaveAttribute('alt', alt);
  }
});

// Versão em inglês (/en): mesmas páginas, mesmos estudos de caso.
const paginasEn = [
  { rota: '/en/', titulo: 'Matheus Henrique', pt: '/' },
  { rota: '/en/projects/', titulo: 'Projects', pt: '/projetos/' },
  { rota: '/en/stack/', titulo: 'Stack', pt: '/stack/' },
  { rota: '/en/ecosystem/', titulo: 'Ecosystem', pt: '/ecossistema/' },
];

for (const { rota, titulo } of paginasEn) {
  test(`${rota} abre em inglês, tem título e cabe na tela sem rolagem lateral`, async ({ page }, info) => {
    const resposta = await page.goto(rota);
    expect(resposta?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo);
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `screenshots/${info.project.name}-en${rota === '/en/' ? '-home' : rota.replace('/en/', '-').replace(/\/$/, '')}.png`, fullPage: true });
  });
}

test('/en/projects lista os 10 projetos em inglês com estudo de caso, código e CI', async ({ page }) => {
  await page.goto('/en/projects');
  await expect(page.getByRole('article')).toHaveCount(10);
  await expect(page.getByRole('link', { name: /^Code for / })).toHaveCount(10);
  await expect(page.getByRole('link', { name: /^Case study for / })).toHaveCount(estudos.length);
  for (const slug of estudos) await expect(page.locator(`a[href="/en/projects/${slug}/"]`)).toHaveCount(1);
});

for (const slug of estudos) {
  test(`case study ${slug} em inglês abre com todas as seções e sem rolagem lateral`, async ({ page }, info) => {
    const resposta = await page.goto(`/en/projects/${slug}`);
    expect(resposta?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    for (const secao of ['Problem', 'Solution', 'Architecture', 'Five key decisions', 'Tests and CI', 'How to run']) {
      await expect(page.getByRole('heading', { level: 2, name: secao })).toBeVisible();
    }
    await expect(page.locator('#decisoes + ol > li')).toHaveCount(5);
    const diagrama = page.locator('figure img');
    await expect(diagrama).toHaveAttribute('alt', /.{60,}/);
    await expect(diagrama).toHaveAttribute('src', `/diagramas/en/${slug}.svg`);
    await diagrama.scrollIntoViewIfNeeded();
    await expect.poll(() => diagrama.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.getByRole('link', { name: 'Code on GitHub' })).toHaveAttribute('href', /^https:\/\/github\.com\/Matheus-Henrique-Santos\//);
    await expect(page.locator('pre code').first()).toContainText('./dev.sh');
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `screenshots/${info.project.name}-en-case-${slug}.png`, fullPage: true });
  });
}

const pares = [
  ...paginasEn.map(({ rota, pt }) => ({ pt, en: rota })),
  ...estudos.map((slug) => ({ pt: `/projetos/${slug}/`, en: `/en/projects/${slug}/` })),
];

test('troca de idioma leva à página equivalente, ida e volta', async ({ page }) => {
  for (const { pt, en } of [pares[1], pares[3], pares[4]]) {
    await page.goto(pt);
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(new RegExp(`${en}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(new RegExp(`:4321${pt}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  }
});

// URLs sempre com barra final: é a forma que o GitHub Pages serve sem 301, então
// canonical, hreflang e menus precisam usá-la (senão o buscador ignora o hreflang).
test('canonical e hreflang são recíprocos e usam a URL final com barra', async ({ request }) => {
  const site = 'https://matheus-henrique-santos.github.io';
  for (const { pt, en } of pares) {
    for (const rota of [pt, en]) {
      const html = await (await request.get(rota)).text();
      expect(html, rota).toContain(`rel="canonical" href="${site}${rota}"`);
      expect(html, rota).toContain(`hreflang="pt-BR" href="${site}${pt}"`);
      expect(html, rota).toContain(`hreflang="en" href="${site}${en}"`);
      expect(html, rota).toContain(`hreflang="x-default" href="${site}${pt}"`);
      for (const [, href] of html.matchAll(/<a href="(\/[^"#]*)"/g)) {
        if (!href.startsWith('/diagramas/')) expect(href, `${rota} → ${href}`).toMatch(/\/$/);
      }
    }
  }
});

test('404 não é indexada, não tem canonical nem og:url e tem título nos dois idiomas', async ({ request }) => {
  const html = await (await request.get('/nao-existe')).text();
  expect(html).toContain('<meta name="robots" content="noindex">');
  expect(html).not.toContain('rel="canonical"');
  expect(html).not.toContain('property="og:url"');
  expect(html).toContain('<title>Página não encontrada · Page not found · Matheus Henrique</title>');
});

// Diagramas com rótulos no idioma da página: EN em /diagramas/en/, um para cada PT.
test('ecossistema usa o diagrama do idioma da página', async ({ page }) => {
  for (const [rota, src] of [['/ecossistema/', '/diagramas/ecossistema.svg'], ['/en/ecosystem/', '/diagramas/en/ecossistema.svg']]) {
    await page.goto(rota);
    await expect(page.locator('figure img')).toHaveAttribute('src', src);
    await expect(page.locator('figure a')).toHaveAttribute('href', src);
  }
  await expect(page.locator('figcaption')).not.toContainText('Portuguese');
});

test('diagramas em inglês têm rótulos em inglês', async ({ request }) => {
  // O Mermaid quebra cada rótulo em <tspan> por palavra.
  const svg = await (await request.get('/diagramas/en/torque.svg')).text();
  expect(svg).toContain('>Scheduler</tspan>');
  expect(svg).not.toContain('>Agendador</tspan>');
  expect(await (await request.get('/diagramas/torque.svg')).text()).toContain('>Agendador</tspan>');
});

// Compartilhamento (LinkedIn, WhatsApp, X): og:url = canonical, imagem absoluta 1200×630.
test('cada página indexável tem og:url, og:image e twitter:card', async ({ request }) => {
  const site = 'https://matheus-henrique-santos.github.io';
  for (const { pt, en } of [pares[0], pares[1], pares[4]]) {
    for (const [rota, locale] of [[pt, 'pt_BR'], [en, 'en_US']]) {
      const html = await (await request.get(rota)).text();
      expect(html, rota).toContain(`<meta property="og:url" content="${site}${rota}">`);
      expect(html, rota).toContain(`<meta property="og:image" content="${site}/og.png">`);
      expect(html, rota).toContain('<meta property="og:image:width" content="1200">');
      expect(html, rota).toContain('<meta property="og:type" content="website">');
      expect(html, rota).toContain(`<meta property="og:locale" content="${locale}">`);
      expect(html, rota).toMatch(/<meta property="og:image:alt" content="[^"]{40,}">/);
      expect(html, rota).toContain('<meta name="twitter:card" content="summary_large_image">');
    }
  }
  const og = await request.get('/og.png');
  expect(og.status()).toBe(200);
  expect(og.headers()['content-type']).toContain('image/png');
  const png = await og.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('robots.txt aponta o sitemap, e o sitemap tem todas as páginas PT/EN com hreflang e sem a 404', async ({ request }) => {
  const site = 'https://matheus-henrique-santos.github.io';
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${site}/sitemap-index.xml`);
  const indice = await (await request.get('/sitemap-index.xml')).text();
  expect(indice).toContain(`<loc>${site}/sitemap-0.xml</loc>`);
  const xml = await (await request.get('/sitemap-0.xml')).text();
  const urls = [...xml.matchAll(/<url>(.*?)<\/url>/g)].map((m) => m[1]);
  const locs = urls.map((u) => u.match(/<loc>(.*?)<\/loc>/)![1].replace(site, ''));
  expect([...locs].sort()).toEqual(pares.flatMap(({ pt, en }) => [pt, en]).sort());
  expect(xml).not.toContain('404');
  for (const { pt, en } of pares) {
    for (const rota of [pt, en]) {
      const u = urls[locs.indexOf(rota)];
      expect(u, rota).toContain(`hreflang="pt-BR" href="${site}${pt}"`);
      expect(u, rota).toContain(`hreflang="en" href="${site}${en}"`);
    }
  }
});

test('estudo de caso marca "Projetos" como seção atual no menu', async ({ page }) => {
  await page.goto('/projetos/torque/');
  await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Projetos' })).toHaveAttribute('aria-current', 'page');
  await page.goto('/en/projects/torque/');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
});
