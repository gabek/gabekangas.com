import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8')
const isHidden = (html) => /<meta\b(?=[^>]*name="robots")(?=[^>]*content="noindex")[^>]*>/.test(html)

test('every page in the sitemap may be listed, and no blog post in it is from before 2015', () => {
  const paths = [...read('sitemap.xml').matchAll(/<loc>https:\/\/gabekangas\.com(.*?)<\/loc>/g)].map(([, path]) => path)
  assert.ok(paths.includes('/lately/') && paths.includes('/about/'))
  for (const path of paths) {
    const html = read(`${decodeURIComponent(path).slice(1)}index.html`)
    assert.ok(!isHidden(html), path)
    if (!/^\/blog\/./.test(path)) continue
    const year = Number(html.match(/<meta\b[^>]*content="(\d{4})-[^>]*property="article:published_time"/)?.[1])
    assert.ok(year >= 2015, `${path} is from ${year}`)
  }
  assert.ok(!existsSync(new URL('../dist/sitemap-index.xml', import.meta.url)))
})

test('older posts, duplicates, junk and mixes stay online but ask not to be listed', () => {
  for (const path of ['blog/2008/04/todays-links', 'blog/1/01', 'junk', 'junk/2019-01-02-weight_loss_badge', 'mixes/dec-3-2020/dec-3-2020']) {
    assert.ok(isHidden(read(`${path}/index.html`)), path)
    assert.ok(!read('sitemap.xml').includes(`/${path}/<`), path)
  }
  for (const file of ['llms.txt', 'index.json', 'blog/index.xml']) assert.doesNotMatch(read(file), /\/blog\/200\d\//, file)
})
