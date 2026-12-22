import { getRssItems } from './rss.mjs'

export async function getRecentTracks() {
  try {
    const items = await getRssItems('https://lfm.xiffy.nl/gabek')
    const tracks = []
    const seen = new Set()
    for (const item of items) {
      const name = item['lfm:track']
      const artist = item['lfm:artist']
      const url = item.link
      const playedAt = Date.parse(item.pubDate)
      if (typeof name !== 'string' || !name || typeof artist !== 'string' || !artist ||
          typeof url !== 'string' || !url.startsWith('https://www.last.fm/music/') ||
          !Number.isFinite(playedAt) || seen.has(url)) continue
      seen.add(url)
      const art = item.enclosure?.['@_url']
      tracks.push({
        name, artist, url,
        art: typeof art === 'string' && /^https:\/\/lastfm(?:-img)?\.freetls\.fastly\.net\//.test(art) ? art : undefined
      })
      if (tracks.length === 9) break
    }
    return tracks
  } catch {
    console.warn('Could not load the Last.fm RSS feed.')
    return []
  }
}

// Last.fm API key (not the shared secret). It only reads public listening data, and the page hands it to the
// browser to ask what is playing right now, so it is visible in the page source.
export const apiKey = import.meta.env?.LASTFM_KEY ?? process.env.LASTFM_KEY

/** @param {any} payload a user.gettopartists response */
export function toTopArtists(payload) {
  const artists = payload?.topartists?.artist
  if (!Array.isArray(artists)) return []
  return artists.flatMap(({ name, playcount, url }) => {
    const plays = Number(playcount)
    return typeof name === 'string' && name && plays > 0 && typeof url === 'string' && url.startsWith('https://www.last.fm/')
      ? [{ name, plays, url }]
      : []
  })
}

export async function getTopArtists() {
  if (!apiKey) return []
  try {
    const response = await fetch(
      `https://ws.audioscrobbler.com/2.0/?method=user.gettopartists&user=Gabek&period=12month&limit=10&format=json&api_key=${apiKey}`,
      { signal: AbortSignal.timeout(5000) }
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return toTopArtists(await response.json())
  } catch (error) {
    console.warn('Could not load Last.fm top artists:', error)
    return []
  }
}
