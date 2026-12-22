// Last.fm has no artist photos or audio, so photos and preview clips come from Deezer.
// Shared by the build and the browser.

/** @param {string} text without a trailing "(Deluxe Edition)", "- Remastered 2009" or the like */
const plainTitle = (text) => text.replace(/\s*(?:\(| - ).*$/, '').trim() || text

/** @param {string} text letters and digits only, so punctuation and case never matter */
const key = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') || text

/** @param {string} type @param {string} artist @param {string} title */
const searchUrl = (type, artist, title) =>
  `https://api.deezer.com/search/${type}?limit=25&q=${encodeURIComponent(`${artist} ${plainTitle(title)}`)}`

/** @param {string} artist @param {string} album */
export const albumSearchUrl = (artist, album) => searchUrl('album', artist, album)

/** @param {string} artist @param {string} title */
export const trackSearchUrl = (artist, title) => searchUrl('track', artist, title)

/**
 * Many artists share a name, so a result only counts when both the artist and the title match.
 * The exact version of the title wins over, say, a remix or live take of it.
 * @param {any} payload @param {string} artist @param {string} title
 */
function findResult(payload, artist, title) {
  if (!Array.isArray(payload?.data)) return
  const results = payload.data.filter((/** @type {any} */ result) =>
    typeof result?.title === 'string' && typeof result.artist?.name === 'string' && key(result.artist.name) === key(artist))
  return results.find((/** @type {any} */ result) => key(result.title) === key(title)) ??
    results.find((/** @type {any} */ result) => key(plainTitle(result.title)) === key(plainTitle(title)))
}

/** @param {any} result */
function artistPhoto(result) {
  const photo = result?.artist.picture_medium
  // Artists without a photo get a URL with an empty image id.
  return typeof photo === 'string' && /^https:\/\/[a-z-]+\.dzcdn\.net\/images\/artist\/[0-9a-f]+\//.test(photo) ? photo : undefined
}

/** @param {unknown} url */
const isPreview = (url) => typeof url === 'string' && /^https:\/\/[a-z0-9-]+\.dzcdn\.net\//.test(url)

/** @param {any} payload the response to albumSearchUrl @param {string} artist @param {string} album */
export const findArtistPhoto = (payload, artist, album) => artistPhoto(findResult(payload, artist, album))

/**
 * The preview is a 30 second MP3 whose link expires after 15 minutes.
 * @param {any} payload the response to trackSearchUrl @param {string} artist @param {string} title
 */
export function findTrack(payload, artist, title) {
  const result = findResult(payload, artist, title)
  const preview = result?.preview
  const cover = result?.album?.cover_medium
  return {
    photo: artistPhoto(result),
    // Albums without a cover get a URL with an empty image id, like artists do.
    cover: typeof cover === 'string' && /^https:\/\/[a-z-]+\.dzcdn\.net\/images\/cover\/[0-9a-f]+\//.test(cover) ? cover : undefined,
    preview: isPreview(preview) ? preview : undefined
  }
}

/** @param {any} payload the response to albumSearchUrl @param {string} artist @param {string} album
 * @returns {string | undefined} */
export function albumTracksUrl(payload, artist, album) {
  const id = findResult(payload, artist, album)?.id
  return Number.isInteger(id) ? `https://api.deezer.com/album/${id}/tracks?limit=100` : undefined
}

/** The tracks of an album that have a clip, in order.
 * @param {any} payload the response to albumTracksUrl
 * @returns {{ name: string, url: string, preview: string }[]} */
export function toAlbumTracks(payload) {
  if (!Array.isArray(payload?.data)) return []
  return payload.data.flatMap((/** @type {any} */ track) =>
    typeof track?.title === 'string' && String(track.link).startsWith('https://www.deezer.com/') && isPreview(track.preview)
      ? [{ name: track.title, url: track.link, preview: track.preview }]
      : [])
}
