import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const mediaPath = z.string().startsWith('/project/')
const mediaFields = {
  label: z.string().min(1),
  anchor: z.string().regex(/^[a-z0-9-]+$/).optional()
}

const soundcloudTracks = z.array(z.object({
  title: z.string().min(1),
  artwork: z.string().startsWith('/images/music/').optional(),
  url: z.url({ protocol: /^https$/, hostname: /^(?:www\.)?soundcloud\.com$/ })
})).optional()

const entries = defineCollection({
  loader: glob({
    base: './content',
    pattern: '**/*.md',
    generateId: ({ entry }) => entry.replace(/\.md$/, '')
  }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date().optional(),
    description: z.string().nullish(),
    draft: z.boolean().default(false),
    // Stays online, but search engines are asked not to list it.
    unlisted: z.boolean().default(false),
    permalink: z.string().regex(/^\/(?:[^/?#]+\/)+$/).optional(),
    tags: z.array(z.string()).nullish(),
    categories: z.array(z.string()).nullish(),
    cardthumbimage: z.string().optional(),
    photo: z.object({ src: z.string().startsWith('/images/'), alt: z.string().min(1) }).optional(),
    featured: z.number().optional(),
    // Not `status`: the imported WordPress entries already use that key for their publish state.
    projectStatus: z.enum(['active', 'retired']).optional(),
    years: z.string().min(4).optional(),
    projectLink: z.object({ label: z.string().min(1), url: z.url({ protocol: /^https$/ }) }).optional(),
    projectMedia: z.array(z.discriminatedUnion('kind', [
      z.object({ ...mediaFields, kind: z.literal('image'), src: mediaPath }),
      z.object({ ...mediaFields, kind: z.literal('video'), src: mediaPath, poster: mediaPath.optional() }),
      z.object({ ...mediaFields, kind: z.literal('vimeo'), id: z.string().regex(/^\d+$/) })
    ])).optional(),
    soundcloud: soundcloudTracks,
    oldSoundcloud: soundcloudTracks
  })
})

export const collections = { entries }
