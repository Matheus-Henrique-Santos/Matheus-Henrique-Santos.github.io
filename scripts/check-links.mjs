// Confere os links internos do site gerado: todo href/src que começa com "/"
// precisa existir em dist/ (arquivo, pasta com index.html ou .html).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const raiz = process.argv[2] ?? 'dist';

function* paginas(dir) {
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) yield* paginas(caminho);
    else if (nome.endsWith('.html')) yield caminho;
  }
}

function existe(url) {
  const limpo = decodeURIComponent(url.split(/[?#]/)[0]).replace(/\/$/, '');
  const base = join(raiz, limpo);
  return [base, join(base, 'index.html'), `${base}.html`].some((c) => existsSync(c) && statSync(c).isFile()) || limpo === '';
}

const quebrados = [];
let total = 0;
for (const pagina of paginas(raiz)) {
  const html = readFileSync(pagina, 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
    total++;
    if (!existe(url)) quebrados.push(`${pagina}: ${url}`);
  }
}

if (quebrados.length > 0) {
  console.error(`Links internos quebrados (${quebrados.length}):\n${quebrados.join('\n')}`);
  process.exit(1);
}
console.log(`${total} links internos conferidos, nenhum quebrado.`);
