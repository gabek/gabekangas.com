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
