import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const output = new URL('../dist/', import.meta.url)
const paths = JSON.parse(readFileSync(new URL('legacy-paths.json', import.meta.url)))
const file = (path) => new URL(path.replace(/^\//, '').split('/').map(encodeURIComponent).join('/'), output)

test('all legacy web paths still have a static output', () => {
  const missing = paths.filter((path) => !existsSync(file(path.endsWith('/') ? `${path}index.html` : path)))
  assert.deepEqual(missing, [])
})

test('posts that shared a Hugo URL keep the original winner and remain individually readable', () => {
  const posts = [
    ['04', '28', '03'],
    ['06', '25', '18'],
    ['07', '31', '21'],
    ['08', '11', '03']
  ]
  for (const [month, winner, other] of posts) {
    const base = `/blog/2008/${month}/todays-links`
    const original = readFileSync(file(`${base}/index.html`), 'utf8')
    const sibling = readFileSync(file(`${base}-${other}/index.html`), 'utf8')
    for (const [html, day] of [[original, winner], [sibling, other]]) {
      const publishedTime = html.match(/<meta\b[^>]*property="article:published_time"[^>]*>/)?.[0]
      assert.ok(publishedTime?.includes(`content="2008-${month}-${day}T`), `${base}, expected day ${day}`)
    }
  }
})

test('the old Mixes landing URLs redirect to Music', () => {
  for (const path of ['/mixes/index.html', '/mixes/page/1/index.html']) {
    const html = readFileSync(file(path), 'utf8')
    assert.match(html, /<meta\b(?=[^>]*http-equiv="refresh")(?=[^>]*content="0;url=\/music\/")[^>]*>/)
  }
})

test('the three original TheCabin URLs redirect to their platform sections', () => {
  for (const [oldSlug, section] of [['web', 'web-chat'], ['for-ios', 'ios'], ['for-android', 'android']]) {
    const html = readFileSync(file(`/project/thecabin-${oldSlug}/index.html`), 'utf8')
    assert.ok(html.includes(`content="0;url=/project/thecabin/#${section}"`), oldSlug)
  }
})

test('the original RSS endpoint keeps full posts and their original GUIDs', () => {
  const rss = readFileSync(file('/index.xml'), 'utf8')
  const path = 'https://gabekangas.com/blog/2026/09/i-miss-twitter/'
  assert.ok(rss.includes(`<guid isPermaLink="true">${path}</guid>`))
  assert.match(rss, /&lt;p&gt;|<!\[CDATA\[<p>/)
})

test('Gemini output and blog drafts are not published', () => {
  assert.equal(existsSync(file('/gemini/')), false)
  assert.equal(existsSync(file('/index.gmi')), false)
  assert.equal(existsSync(file('/playlists/')), false)
})
