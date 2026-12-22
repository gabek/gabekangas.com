import { z } from 'astro/zod'

const user = 'gabekangas'
// Discogs only serves collections and wantlists to signed-in requests, so builds without
// DISCOGS_TOKEN (a personal access token) simply have no records to show.
// Vite loads .env into import.meta.env; CI and tests use the process environment.
const token = import.meta.env?.DISCOGS_TOKEN ?? process.env.DISCOGS_TOKEN
const itemSchema = z.object({
  id: z.number(),
  date_added: z.string(),
  basic_information: z.object({
    title: z.string().min(1),
    year: z.number().optional(),
    cover_image: z.string().startsWith('https://').optional().catch(undefined),
    thumb: z.string().startsWith('https://').optional().catch(undefined),
    artists: z.array(z.object({ name: z.string() })).default([])
  })
})

/** @param {unknown[]} items newest first, at most `limit` */
export function toRecords(items, limit = 12) {
  return items
    .flatMap((item) => {
      const result = itemSchema.safeParse(item)
      return result.success ? [result.data] : []
    })
    .sort((a, b) => b.date_added.localeCompare(a.date_added))
    .slice(0, limit)
    .map(({ id, basic_information: { title, year, cover_image, thumb, artists } }) => ({
      title,
      // Discogs numbers same-named artists, e.g. "Ministry (2)".
      artist: artists.map(({ name }) => name.replace(/ \(\d+\)$/, '')).join(', '),
      year: year || undefined,
      // The placeholder shown for releases without art is not worth a tile.
      cover: cover_image && !cover_image.includes('spacer.gif') ? cover_image : undefined,
      thumb: thumb && !thumb.includes('spacer.gif') ? thumb : undefined,
      url: `https://www.discogs.com/release/${id}`
    }))
}

/** @param {string} path @param {string} key @param {number} limit */
async function read(path, key, limit) {
  if (!token) return []
  try {
    const response = await fetch(`https://api.discogs.com/users/${user}/${path}?per_page=100&sort=added&sort_order=desc`, {
      headers: { Authorization: `Discogs token=${token}`, 'User-Agent': 'gabekangas.com' },
      signal: AbortSignal.timeout(5000)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return toRecords(z.object({ [key]: z.array(z.unknown()) }).parse(await response.json())[key], limit)
  } catch (error) {
    console.warn(`Discogs ${key} unavailable:`, error)
    return []
  }
}

export async function getRecords() {
  const [collection, wants] = await Promise.all([read('collection/folders/0/releases', 'releases', 100), read('wants', 'wants', 12)])
  return { collection, wants }
}
