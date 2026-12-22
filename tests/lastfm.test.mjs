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

test('toTopArtists keeps ranked artists with play counts and drops malformed rows', async () => {
  const { toTopArtists } = await import('../src/lastfm.mjs')
  assert.deepEqual(toTopArtists({ topartists: { artist: [
    { name: 'Nine Inch Nails', playcount: '412', url: 'https://www.last.fm/music/Nine+Inch+Nails' },
    { name: 'No plays', playcount: '0', url: 'https://www.last.fm/music/x' },
    { name: 'Elsewhere', playcount: '3', url: 'https://example.com/' }
  ] } }), [{ name: 'Nine Inch Nails', plays: 412, url: 'https://www.last.fm/music/Nine+Inch+Nails' }])
  assert.deepEqual(toTopArtists({ error: 10 }), [])
})
