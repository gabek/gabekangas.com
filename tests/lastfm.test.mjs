import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getRecentTracks } from '../src/lastfm.mjs'

const track = (name, art = '') => `<item>
  <lfm:track>${name}</lfm:track><lfm:artist>Artist &amp; Friends</lfm:artist>
  <link>https://www.last.fm/music/Artist/_/${name}</link>
  <pubDate>Fri, 24 Jul 2026 01:09:00 -0000</pubDate>
  ${art && `<enclosure url="${art}"/>`}
</item>`

test('reads up to nine distinct RSS plays and decodes artist names and cover art', async (t) => {
  const art = 'https://lastfm-img.freetls.fastly.net/i/u/art.png'
  const names = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth']
  t.mock.method(globalThis, 'fetch', async () => new Response(
    `<rss xmlns:lfm="https://www.last.fm/api"><channel>${track('First', art)}${names.map((name) => track(name)).join('')}</channel></rss>`
  ))
  const tracks = await getRecentTracks()
  assert.deepEqual(tracks.map(({ name }) => name), names.slice(0, 9))
  assert.equal(tracks[0].artist, 'Artist & Friends')
  assert.equal(tracks[0].art, art)
  assert.equal(tracks[1].art, undefined)
})

test('decodes numeric character references in Last.fm track titles', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(
    `<rss xmlns:lfm="https://www.last.fm/api"><channel>${track('Me, I&#39;m Not')}${track('It&#x2019;s Late')}</channel></rss>`
  ))
  const tracks = await getRecentTracks()
  assert.deepEqual(tracks.map(({ name }) => name), ["Me, I'm Not", 'It’s Late'])
})

test('an unavailable or malformed feed leaves the section empty', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  assert.deepEqual(await getRecentTracks(), [])
  fetch.mock.mockImplementation(async () => new Response('<rss><channel></rss>'))
  assert.deepEqual(await getRecentTracks(), [])
})

test('toTopArtists keeps artists in rank order and drops malformed rows', async () => {
  const { toTopArtists } = await import('../src/lastfm.mjs')
  assert.deepEqual(toTopArtists({ topartists: { artist: [
    { name: 'Nine Inch Nails', playcount: '412', url: 'https://www.last.fm/music/Nine+Inch+Nails' },
    { name: 'Elsewhere', playcount: '3', url: 'https://example.com/' }
  ] } }), [{ name: 'Nine Inch Nails', url: 'https://www.last.fm/music/Nine+Inch+Nails' }])
  assert.deepEqual(toTopArtists({ error: 10 }), [])
})

test('findArtistPhoto tells same-named artists apart by album', async () => {
  const { findArtistPhoto } = await import('../src/deezer.mjs')
  const photo = (id) => `https://cdn-images.dzcdn.net/images/artist/${id}/250x250-000000-80-0-0.jpg`
  const result = (title, name, id) => ({ title, artist: { name, picture_medium: photo(id) } })
  const payload = { data: [
    result('Blue Sky', 'Iris', 'aaa'), result('Wrath', 'Someone Else', 'bbb'), result('Wrath (Deluxe Edition)', 'IRIS', 'ccc')
  ] }
  assert.equal(findArtistPhoto(payload, 'Iris', 'Wrath'), photo('ccc'))
  assert.equal(findArtistPhoto(payload, 'Iris', 'Radiant'), undefined)
  assert.equal(findArtistPhoto({ data: [result('Wrath', 'Iris', '')] }, 'Iris', 'Wrath'), undefined)
  assert.equal(findArtistPhoto({ error: {} }, 'Iris', 'Wrath'), undefined)
})

test('findTrack prefers the exact version of a song and ignores punctuation', async () => {
  const { findTrack } = await import('../src/deezer.mjs')
  const preview = (id) => `https://cdnt-preview.dzcdn.net/api/1/${id}.mp3?hdnea=x`
  const result = (title, name, id) => ({ title, artist: { name }, preview: id && preview(id) })
  const payload = { data: [
    result('Me, I’m Not (Remix)', 'Nine Inch Nails', 'remix'), result("Me, I'm Not", 'A Cover Band', 'cover'),
    result("Me, I'm Not", 'Nine Inch Nails', 'original'), result('A Day In The Life (Remastered 2009)', 'The Beatles', 'day'),
    result('Silent', 'Nine Inch Nails', '')
  ] }
  assert.equal(findTrack(payload, 'Nine Inch Nails', "Me, I'm Not").preview, preview('original'))
  assert.equal(findTrack(payload, 'Nine Inch Nails', "Me, I'm Not (Live)").preview, preview('remix'))
  assert.equal(findTrack(payload, 'The Beatles', 'A Day in the Life - Remastered 2009').preview, preview('day'))
  assert.equal(findTrack(payload, 'Nine Inch Nails', 'Silent').preview, undefined)
  assert.deepEqual(findTrack(undefined, 'Nine Inch Nails', 'Silent'), { photo: undefined, cover: undefined, preview: undefined })
})

test('albums resolve to their own tracks, leaving out those without a clip', async () => {
  const { albumTracksUrl, toAlbumTracks } = await import('../src/deezer.mjs')
  const albums = { data: [
    { id: 1, title: 'Year Zero', artist: { name: 'A Tribute Band' } },
    { id: 2, title: 'Year Zero (Deluxe)', artist: { name: 'Nine Inch Nails' } }
  ] }
  assert.equal(albumTracksUrl(albums, 'Nine Inch Nails', 'Year Zero'), 'https://api.deezer.com/album/2/tracks?limit=100')
  assert.equal(albumTracksUrl(albums, 'Nine Inch Nails', 'The Fragile'), undefined)
  const preview = 'https://cdnt-preview.dzcdn.net/api/1/a.mp3?hdnea=x'
  assert.deepEqual(toAlbumTracks({ data: [
    { title: 'Survivalism', link: 'https://www.deezer.com/track/3', preview },
    { title: 'No clip', link: 'https://www.deezer.com/track/4', preview: '' }
  ] }), [{ name: 'Survivalism', url: 'https://www.deezer.com/track/3', preview }])
  assert.deepEqual(toAlbumTracks({ error: {} }), [])
})
