import { existsSync } from 'node:fs';
import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Cada projeto do portfólio vem de src/data/projects.json; campo faltando ou
// fora do formato quebra o build (o CI pega antes de publicar).
const projects = defineCollection({
  loader: file('src/data/projects.json'),
  schema: z.object({
    name: z.string().min(1),
    repo: z.string().regex(/^[A-Za-z0-9._-]+$/),
    summary: z.string().min(20).max(320),
    kind: z.enum(['produto', 'serviço', 'fintech']),
    stack: z.array(z.string().min(1)).min(1),
    status: z.enum(['funcional', 'em andamento']),
    highlights: z.array(z.string().min(1)).min(1).max(5),
    order: z.number().int().min(1),
    // Versão em inglês (rotas /en): obrigatória, para o site não sair pela metade.
    en: z.object({
      name: z.string().min(1),
      summary: z.string().min(20).max(320),
      highlights: z.array(z.string().min(1)).min(1).max(5),
    }),
  }),
});

// Estudos de caso: um Markdown por projeto em src/content/cases/<id>.md (PT) e
// src/content/cases-en/<id>.md (EN). O corpo é a seção "Arquitetura"; o resto é
// tipado e obrigatório. A página de cada idioma exige o par do outro.
const caseSchema = (lang: 'pt' | 'en') =>
  z.object({
    project: reference('projects'),
    title: z.string().min(1),
    summary: z.string().min(60).max(200),
    problem: z.string().min(80),
    solution: z.array(z.string().min(20)).min(3).max(6),
    diagram: z.object({
      // PT usa /diagramas/<nome>.svg e EN /diagramas/en/<nome>.svg (rótulos no idioma da página).
      src: z
        .string()
        .regex(lang === 'pt' ? /^\/diagramas\/[a-z0-9-]+\.svg$/ : /^\/diagramas\/en\/[a-z0-9-]+\.svg$/, `diagrama fora de ${lang === 'pt' ? '/diagramas/' : '/diagramas/en/'}`)
        .refine((src) => existsSync(`public${src}`), 'diagrama não encontrado em public/diagramas (rode scripts/render-diagrams.sh)'),
      alt: z.string().min(60),
    }),
    decisions: z.array(z.string().min(20)).length(5),
    tests: z.array(z.string().min(20)).min(2).max(4),
    run: z.object({
      wsl: z.string().includes('./dev.sh'),
      windows: z.string().includes('dev.ps1'),
      url: z.url().startsWith('http://localhost:'),
      // Só a credencial (vai num <code> para copiar): app = login de desenvolvimento,
      // serviço = a chave de API dev, API sem estado = diz que não tem. O resto vai em note.
      login: z
        .string()
        .refine(
          (v) => v === 'Matheus / 123' || /^[a-z]{2}_dev_matheus_123$/.test(v) || v === (lang === 'pt' ? 'sem chave' : 'no key'),
          lang === 'pt'
            ? 'use só "Matheus / 123", a chave *_dev_matheus_123 ou "sem chave" (o resto vai em note)'
            : 'use only "Matheus / 123", the *_dev_matheus_123 key or "no key" (the rest goes in note)',
        ),
      // Onde entrar, Mailpit, pré-requisito… em texto corrido, fora do <code>.
      note: z.string().min(5).max(160).optional(),
    }),
  });

const cases = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/cases' }),
  schema: caseSchema('pt'),
});

const casesEn = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/cases-en' }),
  schema: caseSchema('en'),
});

export const collections = { projects, cases, casesEn };
