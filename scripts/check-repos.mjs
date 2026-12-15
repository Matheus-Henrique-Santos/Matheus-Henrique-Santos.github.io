// Confere, no site já gerado, que todo repositório do GitHub citado existe, é público e não foi renomeado:
// um card ou estudo de caso apontando para repo privado ou apagado vira 404 para o recrutador.
//   node scripts/check-repos.mjs dist          (GITHUB_TOKEN opcional: só aumenta o limite da API)
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const DONO = 'Matheus-Henrique-Santos';
const pasta = process.argv[2] ?? 'dist';
const padrao = new RegExp(`https://github\\.com/${DONO}/([A-Za-z0-9._-]+)`, 'g');

async function* htmls(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const caminho = join(dir, e.name);
    if (e.isDirectory()) yield* htmls(caminho);
    else if (e.name.endsWith('.html')) yield caminho;
  }
}

const citados = new Map(); // repo → primeira página que cita
for await (const arquivo of htmls(pasta)) {
  for (const [, bruto] of (await readFile(arquivo, 'utf8')).matchAll(padrao)) {
    const repo = bruto.replace(/\.git$/, ''); // "git clone https://github.com/…/repo.git" nos comandos
    if (!citados.has(repo)) citados.set(repo, arquivo.slice(pasta.length));
  }
}
if (citados.size === 0) {
  console.error(`nenhum link para github.com/${DONO}/… em ${pasta} (o build rodou?)`);
  process.exit(1);
}

const cabecalhos = { accept: 'application/vnd.github+json', 'user-agent': 'portfolio-check-repos' };
if (process.env.GITHUB_TOKEN) cabecalhos.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function consultar(repo) {
  for (let tentativa = 1; ; tentativa++) {
    const r = await fetch(`https://api.github.com/repos/${DONO}/${repo}`, { headers: cabecalhos });
    if (r.status < 500 || tentativa === 3) return r;
    await new Promise((ok) => setTimeout(ok, 2000 * tentativa));
  }
}

const problemas = [];
for (const [repo, pagina] of [...citados].sort()) {
  const r = await consultar(repo);
  if (r.status === 404) problemas.push(`${repo}: não existe ou é privado (citado em ${pagina})`);
  else if (!r.ok) problemas.push(`${repo}: API do GitHub respondeu ${r.status}`);
  else {
    const dados = await r.json();
    if (dados.private) problemas.push(`${repo}: é privado (citado em ${pagina})`);
    else if (dados.full_name.toLowerCase() !== `${DONO}/${repo}`.toLowerCase()) {
      problemas.push(`${repo}: foi renomeado para ${dados.full_name} (citado em ${pagina})`);
    } else if (dados.archived) problemas.push(`${repo}: está arquivado (citado em ${pagina})`);
  }
}

if (problemas.length) {
  console.error(`Repositórios com problema:\n- ${problemas.join('\n- ')}`);
  process.exit(1);
}
console.log(`${citados.size} repositórios citados no site: todos existem e são públicos.`);
