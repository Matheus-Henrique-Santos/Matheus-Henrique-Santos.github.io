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
  'torque', 'zenfisio', 'super-gestao', 'meus-gastos', 'ecommerce',
  'ledger-api', 'pix-brcode', 'doc-forge', 'notifica-api', 'agenda-api',
];

test('cada projeto com estudo de caso tem o link no card', async ({ page }) => {
  await page.goto('/projetos');
  const links = page.getByRole('link', { name: /^Estudo de caso de / });
  await expect(links).toHaveCount(estudos.length);
  for (const slug of estudos) await expect(page.locator(`a[href="/projetos/${slug}"]`)).toHaveCount(1);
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
    await diagrama.scrollIntoViewIfNeeded();
    await expect.poll(() => diagrama.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.getByRole('link', { name: 'Código no GitHub' })).toHaveAttribute('href', /^https:\/\/github\.com\/Matheus-Henrique-Santos\//);
    await expect(page.locator('pre code').first()).toContainText('./dev.sh');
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
  for (const slug of ['torque', 'zenfisio', 'meus-gastos', 'agenda-api', 'notifica-api', 'doc-forge']) {
    await expect(page.locator(`main a[href="/projetos/${slug}"]`).first()).toBeVisible();
  }
});
