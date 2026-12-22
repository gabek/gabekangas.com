import { albumSearchUrl, albumTracksUrl, findTrack, toAlbumTracks, trackSearchUrl } from './deezer.mjs'
import type { Track } from './soundcloud'

/**
 * Deezer only answers browsers with a script to run (JSONP). A sandboxed frame runs it without
 * access to this page, and passes back plain data.
 */
export function searchDeezer(url: string) {
  return new Promise<unknown>((resolve) => {
    const frame = document.createElement('iframe')
    const finish = (data?: unknown) => {
      clearTimeout(timer)
      removeEventListener('message', receive)
      frame.remove()
      resolve(data)
    }
    const receive = (event: MessageEvent) => { if (event.source === frame.contentWindow) finish(event.data) }
    const timer = setTimeout(finish, 4000)
    addEventListener('message', receive)
    frame.hidden = true
    frame.sandbox.add('allow-scripts')
    frame.srcdoc = `<script>function done(data) { parent.postMessage(data, '*') }<\/script>
      <script src="${url}&amp;output=jsonp&amp;callback=done"><\/script>`
    document.body.append(frame)
  })
}

/** A fresh link to a song's preview clip; the links only last 15 minutes. */
export const findPreview = async (artist: string, name: string) =>
  findTrack(await searchDeezer(trackSearchUrl(artist, name)), artist, name).preview

/** How a song is named in the site player. */
export const songTitle = (name: string, artist: string) => `${name} · ${artist}`

// Kept for less than the 15 minutes that preview links last.
const albumLifetime = 10 * 60_000
const albums = new Map<string, { at: number; tracks: Promise<ReturnType<typeof toAlbumTracks>> }>()

function findAlbumTracks(artist: string, album: string) {
  const search = albumSearchUrl(artist, album)
  const known = albums.get(search)
  if (known && Date.now() - known.at < albumLifetime) return known.tracks
  const tracks = searchDeezer(search).then(async (found) => {
    const url = albumTracksUrl(found, artist, album)
    return url ? toAlbumTracks(await searchDeezer(url)) : []
  })
  albums.set(search, { at: Date.now(), tracks })
  return tracks
}

/** A record's previews in order, ready for the site player; empty if there are none. */
export async function albumQueue(artist: string, album: string, artwork?: string): Promise<Track[]> {
  return (await findAlbumTracks(artist, album)).map(({ name, url }) => ({
    url,
    title: name,
    artwork,
    list: `${artist} - ${album}`,
    clip: async () => (await findAlbumTracks(artist, album)).find((track) => track.url === url)?.preview,
    page: '/lately/'
  }))
}
