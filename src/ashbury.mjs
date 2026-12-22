import { z } from 'astro/zod'

const origin = 'https://ashbury.app/'
const feedBase = `${origin}api/v1/users/73daec76-fdf4-45c1-9ca7-6030f90e6c94/`
// Public listings for upcoming shows that Ashbury does not link to.
const eventListings = new Map([
  ['6c89ec29-2756-4c94-9bd3-5392b2e64e01', 'https://www.augusthallsf.com/tm-event/vnv-nation-an-evening-with/']
])
const feedSchema = z.object({ items: z.array(z.unknown()) })
const showSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  content_text: z.string(),
  image: z.string().startsWith(origin).optional().catch(undefined),
  url: z.string().startsWith(origin).optional().catch(undefined),
  _ashbury: z.object({ artist_name: z.string().nullish(), event_date: z.iso.date(), event_time: z.string().nullish() })
})

/** @param {'history' | 'upcoming'} feed */
async function readShows(feed) {
  try {
    const response = await fetch(`${feedBase}${feed}.json`, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return feedSchema.parse(await response.json()).items.flatMap((item) => {
      const result = showSchema.safeParse(item)
      return result.success ? [result.data] : []
    })
  } catch (error) {
    console.warn(`Ashbury ${feed} feed unavailable:`, error)
    return []
  }
}

/** @param {z.infer<typeof showSchema>} show */
const localStart = ({ _ashbury: { event_date, event_time } }) =>
  `${event_date}T${event_time ?? ''}`

export async function getShows() {
  const [upcoming, history] = await Promise.all([readShows('upcoming'), readShows('history')])
  const next = upcoming.sort((a, b) => localStart(a).localeCompare(localStart(b)))[0]
  history.sort((a, b) => localStart(b).localeCompare(localStart(a)))
  return {
    next: next && { ...next, url: next.url ?? (next.id && eventListings.get(next.id)) },
    recent: history.slice(0, 3),
    history
  }
}
