import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const date = z.coerce.date();

const source = z.object({ label: z.string(), url: z.url().optional() });
const history = z.object({ date, note: z.string() });

const base = {
  title: z.string(),
  seoTitle: z.string(),
  description: z.string().min(40).max(180),
  datePublished: date,
  dateModified: date,
  lastVerifiedAt: date,
  contentYear: z.number().int().min(2026),
  updateHistory: z.array(history).min(1),
  sources: z.array(source).min(1),
};

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    ...base,
    order: z.number().int(),
    category: z.enum(['connection', 'stability', 'device', 'isp', 'choose']),
    keywords: z.array(z.string()).min(1),
    related: z.array(z.string()).default([]),
    technical: z.boolean().default(false),
  }),
});

// 专题页：文件名即 URL 段，嵌套目录对应嵌套 URL。
const topics = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/topics' }),
  schema: z.object({
    ...base,
    h1: z.string(),
    path: z.string().regex(/^\/[a-z0-9\-/]+\/$/),
    lead: z.string(),
    section: z.enum(['connection', 'stability', 'research']),
    symptom: z.string().optional(),
    related: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
  }),
});

export const collections = { articles, topics };
