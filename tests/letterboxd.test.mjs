import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getRecentMovies } from '../src/letterboxd.mjs'

const poster = 'https://a.ltrbxd.com/resized/film-poster/example.jpg'
const movie = (title, date, details = '') => `<item>
  <letterboxd:filmTitle>${title}</letterboxd:filmTitle>
  <link>https://letterboxd.com/gabekangas/film/${title}/</link>
  ${date ? `<letterboxd:watchedDate>${date}</letterboxd:watchedDate>` : ''}${details}
</item>`

test('lists the six latest actual watches, excluding entries with no watch date', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(`<rss xmlns:letterboxd="https://letterboxd.com"><channel>
    ${movie('Old', '2026-09-20')}${movie('Not-watched')}${movie('Second', '2026-11-10')}
    ${movie('Newest', '2026-11-23', `<letterboxd:memberRating>2.5</letterboxd:memberRating><description><![CDATA[<p><img src="${poster}"/></p>]]></description>`)}
    ${movie('Third', '2026-10-23', '<description><![CDATA[<img src="https://example.com/poster.jpg"/>]]></description>')}
    ${movie('Sixth', '2026-09-21')}${movie('Fourth', '2026-10-04')}${movie('Fifth', '2026-10-02')}
  </channel></rss>`))
  const movies = await getRecentMovies()
  assert.deepEqual(movies.map(({ title }) => title), ['Newest', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'])
  assert.equal(movies[0].rating, 2.5)
  assert.equal(movies[0].poster, poster)
  assert.equal(movies[1].rating, undefined)
  assert.equal(movies[2].poster, undefined)
})

test('an unavailable Letterboxd feed leaves the list empty', async (t) => {
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  assert.deepEqual(await getRecentMovies(), [])
})
