// Idiomas do site: português nas rotas atuais e inglês sob /en. As rotas de cada
// página nos dois idiomas ficam aqui, para o seletor de idioma e o hreflang
// sempre apontarem para a página equivalente. Toda URL termina em "/", a forma
// que o GitHub Pages serve sem redirecionar (canonical, hreflang e menus iguais).
export type Lang = 'pt' | 'en';

const ROUTES = {
  home: { pt: '/', en: '/en/' },
  projects: { pt: '/projetos/', en: '/en/projects/' },
  ecosystem: { pt: '/ecossistema/', en: '/en/ecosystem/' },
  stack: { pt: '/stack/', en: '/en/stack/' },
} as const;

export type RouteKey = keyof typeof ROUTES;

export const route = (lang: Lang, key: RouteKey): string => ROUTES[key][lang];
/** Diagrama pré-renderizado do idioma (scripts/render-diagrams.sh): PT na raiz, EN em /diagramas/en/. */
export const diagramSrc = (lang: Lang, name: string): string => `/diagramas/${lang === 'pt' ? '' : 'en/'}${name}.svg`;
export const casePath = (lang: Lang, id: string): string => `${ROUTES.projects[lang]}${id}/`;

const clean = (pathname: string) => pathname.replace(/\/$/, '') || '/';

export const langFromPath = (pathname: string): Lang => {
  const p = clean(pathname);
  return p === '/en' || p.startsWith('/en/') ? 'en' : 'pt';
};

/** A mesma página nos dois idiomas, ou undefined quando não tem par (404). */
export function alternates(pathname: string): Record<Lang, string> | undefined {
  const p = clean(pathname);
  for (const paths of Object.values(ROUTES)) {
    if (clean(paths.pt) === p || clean(paths.en) === p) return { pt: paths.pt, en: paths.en };
  }
  for (const lang of ['pt', 'en'] as const) {
    const prefix = ROUTES.projects[lang];
    if (p.startsWith(prefix)) {
      const id = p.slice(prefix.length);
      if (/^[a-z0-9-]+$/.test(id)) return { pt: casePath('pt', id), en: casePath('en', id) };
    }
  }
  return undefined;
}

export const ui = {
  pt: {
    htmlLang: 'pt-BR',
    ogLocale: 'pt_BR',
    ogImageAlt: 'Matheus Henrique, desenvolvedor back-end: Laravel/PHP e projetos fintech em Java, Clojure e Go.',
    skip: 'Pular para o conteúdo',
    navLabel: 'Principal',
    nav: { home: 'Início', projects: 'Projetos', ecosystem: 'Ecossistema', stack: 'Stack' },
    switchLabel: 'English',
    switchTitle: 'Read this page in English',
    footerRole: 'Matheus Henrique · desenvolvedor back-end',
    kind: { produto: 'Produto', serviço: 'Serviço reutilizável', fintech: 'Fintech' },
    card: {
      techLabel: 'Tecnologias',
      caseStudy: 'Estudo de caso',
      code: 'Código',
      of: 'de',
      runs: 'Roda com 1 comando (dev.sh / dev.ps1)',
      inProgress: 'Em andamento',
    },
    case: {
      breadcrumb: 'Trilha',
      codeOnGithub: 'Código no GitHub',
      problem: 'Problema',
      solution: 'Solução',
      architecture: 'Arquitetura',
      diagramHint: 'Abra o diagrama em tamanho real clicando nele.',
      decisions: 'Decisões em 5 linhas',
      tests: 'Testes e CI',
      run: 'Como rodar',
      needsDocker: 'Precisa de Docker (no Windows, Docker Desktop com WSL2).',
      wsl: 'WSL / Linux',
      windows: 'Windows (PowerShell)',
      opensAt: 'Abre em',
      access: 'acesso',
    },
  },
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    ogImageAlt: 'Matheus Henrique, back-end developer: Laravel/PHP and fintech projects in Java, Clojure and Go.',
    skip: 'Skip to content',
    navLabel: 'Main',
    nav: { home: 'Home', projects: 'Projects', ecosystem: 'Ecosystem', stack: 'Stack' },
    switchLabel: 'Português',
    switchTitle: 'Ler esta página em português',
    footerRole: 'Matheus Henrique · back-end developer',
    kind: { produto: 'Product', serviço: 'Reusable service', fintech: 'Fintech' },
    card: {
      techLabel: 'Technologies',
      caseStudy: 'Case study',
      code: 'Code',
      of: 'for',
      runs: 'Runs with 1 command (dev.sh / dev.ps1)',
      inProgress: 'In progress',
    },
    case: {
      breadcrumb: 'Breadcrumb',
      codeOnGithub: 'Code on GitHub',
      problem: 'Problem',
      solution: 'Solution',
      architecture: 'Architecture',
      diagramHint: 'Open the diagram at full size by clicking it.',
      decisions: 'Five key decisions',
      tests: 'Tests and CI',
      run: 'How to run',
      needsDocker: 'Requires Docker (on Windows, Docker Desktop with WSL2).',
      wsl: 'WSL / Linux',
      windows: 'Windows (PowerShell)',
      opensAt: 'Opens at',
      access: 'access',
    },
  },
} as const;
