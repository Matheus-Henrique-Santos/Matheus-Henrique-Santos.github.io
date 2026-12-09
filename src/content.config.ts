import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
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
  }),
});

export const collections = { projects };
