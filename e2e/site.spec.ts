import { expect, test } from '@playwright/test';

const paginas = [
  { rota: '/', titulo: 'Matheus Henrique' },
  { rota: '/projetos', titulo: 'Projetos' },
  { rota: '/stack', titulo: 'Stack' },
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
