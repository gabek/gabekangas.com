import { findTrack, trackSearchUrl } from './deezer.mjs'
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
  return artists.flatMap(({ name, url }) =>
    typeof name === 'string' && name && typeof url === 'string' && url.startsWith('https://www.last.fm/')
      ? [{ name, url }]
      : [])
}

/** @param {string} url */
async function readJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

/** @type {Map<string, Promise<any>>} */
const answers = new Map()

/** Like readJson, but asks only once per build however many pages want the answer.
 * @param {string} url */
function readOnce(url) {
  const known = answers.get(url)
  if (known) return known
  const answer = readPatiently(url)
  answers.set(url, answer)
  answer.catch(() => answers.delete(url))
  return answer
}

/** Deezer allows 50 requests every 5 seconds, and says so in a normal reply when there are more.
 * @param {string} url */
async function readPatiently(url) {
  for (let attempt = 1; ; attempt++) {
    const payload = await readJson(url)
    if (payload?.error?.code !== 4) return payload
    if (attempt === 4) throw new Error('Deezer quota exceeded')
    await new Promise((resolve) => setTimeout(resolve, 5000))
  }
}

/** @param {string} artist @param {string} name @returns {Promise<{ photo?: string, cover?: string, preview?: string }>} */
export async function lookUpTrack(artist, name) {
  try {
    return findTrack(await readOnce(trackSearchUrl(artist, name)), artist, name)
  } catch (error) {
    console.warn(`Could not look up ${name} by ${artist}:`, error)
    return {}
  }
}

/** A photo of the artist, and the first of these songs that has a clip.
 * @param {string} artist @param {{ name: string, url: string }[]} songs most played first */
async function illustrate(artist, songs) {
  let photo
  for (const { name, url } of songs.slice(0, 3)) {
    const found = await lookUpTrack(artist, name)
    photo ??= found.photo
    if (found.preview) return { photo, song: { name, url } }
  }
  return { photo }
}

/** @param {string} method @param {number} limit */
const topOfTheYear = (method, limit) =>
  readJson(`https://ws.audioscrobbler.com/2.0/?method=${method}&user=Gabek&period=12month&limit=${limit}&format=json&api_key=${apiKey}`)

export async function getTopArtists() {
  if (!apiKey) return []
  try {
    const [artists, tracks] = await Promise.all([
      topOfTheYear('user.gettopartists', 10).then(toTopArtists),
      topOfTheYear('user.gettoptracks', 500).then((payload) => payload?.toptracks?.track ?? [])
    ])
    return await Promise.all(artists.map(async (artist) => ({
      ...artist,
      ...await illustrate(artist.name, tracks.filter((/** @type {any} */ track) => track.artist?.name === artist.name))
    })))
  } catch (error) {
    console.warn('Could not load Last.fm top artists:', error)
    return []
  }
}

/** A song with a clip by this artist: the one Gabe has played most, or else their most popular.
 * Finds nothing for a line-up of several artists.
 * @param {string} artist */
export async function getArtistSong(artist) {
  if (!apiKey) return
  const api = `https://ws.audioscrobbler.com/2.0/?format=json&api_key=${apiKey}`
  try {
    const played = await readOnce(`${api}&method=user.gettoptracks&user=Gabek&period=overall&limit=1000`)
    /** @type {any[]} */
    let songs = (played?.toptracks?.track ?? []).filter((/** @type {any} */ track) =>
      track.artist?.name?.toLowerCase() === artist.toLowerCase())
    if (songs.length === 0) {
      const popular = await readOnce(`${api}&method=artist.gettoptracks&artist=${encodeURIComponent(artist)}&limit=3`)
      songs = popular?.toptracks?.track ?? []
    }
    return (await illustrate(artist, songs)).song
  } catch (error) {
    console.warn(`Could not look up a song by ${artist}:`, error)
  }
}
