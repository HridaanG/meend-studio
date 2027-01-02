import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Typed Astro Content Layer collections (Astro 5+/7 syntax).
 *
 * v2 handoff: drop real track JSON files into src/content/tracks/,
 * real founder bios into src/content/founders/, and update notes.json
 * in src/content/listening-notes/. Media paths currently reference
 * placeholder assets under public/media/placeholders/.
 */

const wordCount = (value: string) =>
  value.trim().split(/\s+/).filter(Boolean).length;

const sentenceCount = (value: string) =>
  value
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean).length;

const originTagSchema = z.enum(['catalog', 'study', 'wip']);

const abPairSchema = z.object({
  sketchClip: z.string().min(1),
  finalClip: z.string().min(1),
});

const stemSchema = z.object({
  label: z.string().min(1),
  clip: z.string().min(1),
});

const arrangementSectionSchema = z
  .object({
    section: z.string().min(1),
    startPct: z.number().min(0).max(100),
    endPct: z.number().min(0).max(100),
  })
  .refine((entry) => entry.endPct > entry.startPct, {
    message: 'arrangementMap endPct must be greater than startPct',
  });

const tracks = defineCollection({
  loader: glob({ base: './src/content/tracks', pattern: '**/*.json' }),
  schema: z.object({
    title: z.string().min(1),
    artist: z.string().min(1),
    year: z.number().int().min(2000).max(2035).optional(),
    duration: z
      .string()
      .regex(/^\d{1,2}:\d{2}$/, 'Use m:ss or mm:ss format')
      .optional(),
    bpm: z.number().int().min(40).max(220).optional(),
    keyOrMood: z.string().min(1).optional(),
    originTag: originTagSchema,
    category: z.string().min(1).optional(),
    producerCredit: z.string().min(1),
    roleCredits: z.array(z.string().min(1)).min(1),
    externalUrl: z.url().optional(),
    linerNote: z
      .string()
      .min(1)
      .refine((text) => sentenceCount(text) <= 2, {
        message: 'linerNote must be 2 sentences or fewer',
      }),
    audioClip: z.string().min(1),
    peaksJson: z.string().min(1),
    coverImage: z.string().min(1).optional(),
    featured: z.boolean().default(false),
    abPair: abPairSchema.optional(),
    stems: z.array(stemSchema).min(1).optional(),
    arrangementMap: z.array(arrangementSectionSchema).min(1).optional(),
  }),
});

const projectThemeSchema = z.object({
  bg: z.string().min(1),
  surface: z.string().min(1),
  ink: z.string().min(1),
  muted: z.string().min(1),
  accent: z.string().min(1),
  accentSecondary: z.string().min(1),
  rule: z.string().min(1),
  tagLabel: z.string().min(1),
});

const projectItemSchema = z.object({
  title: z.string().min(1),
  duration: z
    .string()
    .regex(/^\d{1,2}:\d{2}$/, 'Use m:ss or mm:ss format')
    .optional(),
  note: z.string().min(1).optional(),
  audioClip: z.string().min(1).optional(),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/projects' }),
  schema: z.object({
    title: z.string().min(1),
    folder: z.string().min(1),
    category: z.string().min(1),
    status: z.enum(['placeholder', 'wip', 'released']),
    year: z.number().int().min(2000).max(2035).optional(),
    summary: z
      .string()
      .min(1)
      .refine((text) => sentenceCount(text) <= 2, {
        message: 'Project summary must be 2 sentences or fewer',
      }),
    roles: z.array(z.string().min(1)).min(1),
    mediaFolder: z.string().min(1),
    featured: z.boolean().default(true),
    order: z.number().int().min(1).default(1),
    theme: projectThemeSchema,
    items: z.array(projectItemSchema).optional(),
    abPair: abPairSchema.optional(),
    stems: z.array(stemSchema).min(1).optional(),
  }),
});

const founders = defineCollection({
  loader: glob({ base: './src/content/founders', pattern: '**/*.json' }),
  schema: z.object({
    name: z.string().min(1),
    role: z.string().min(1),
    bio: z
      .string()
      .min(1)
      .refine((text) => wordCount(text) <= 70, {
        message: 'Founder bio must be 70 words or fewer',
      }),
    edgeTag: z.string().min(1),
    photo: z.string().min(1).optional(),
    externalLink: z.url(),
    order: z.number().int().min(1),
  }),
});

const listeningNotes = defineCollection({
  loader: file('./src/content/listening-notes/notes.json'),
  schema: z.object({
    title: z.string().min(1),
    artist: z.string().min(1),
    note: z.string().min(1).max(160),
    url: z.url(),
  }),
});

export const collections = {
  tracks,
  projects,
  founders,
  listeningNotes,
};
