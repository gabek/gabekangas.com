import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getGitHubProjects } from '../src/github-projects.mjs'

const repo = (nameWithOwner, isPrivate = false) => ({
  nameWithOwner, isPrivate, url: `https://github.com/${nameWithOwner}`, description: 'Project description'
})
const date = (day) => `2026-12-0${day}T00:00:00Z`
const contribution = (name, day, isPrivate) => ({
  repository: repo(name, isPrivate),
  contributions: { nodes: [{ occurredAt: date(day) }] }
})
const release = (name, day, flags = {}) => ({
  ...repo(name),
  latestRelease: {
    tagName: 'v1.0.0', url: `https://github.com/${name}/releases/tag/v1.0.0`,
    publishedAt: date(day), isDraft: false, isPrerelease: false, ...flags
  }
})

test('lists public contributions and stable releases across GitHub API pages', async (t) => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (_url, { body }) => {
    const { variables } = JSON.parse(body)
    requests.push(variables)
    const firstPage = variables.after === null
    return Response.json({ data: { user: {
      contributionsCollection: firstPage ? { commitContributionsByRepository: [
        contribution('other/older', 1), contribution('gabek/gabek', 9),
        contribution('other/private', 8, true), contribution('owncast/owncast', 6)
      ] } : undefined,
      repositoriesContributedTo: {
        nodes: firstPage ? [release('other/older', 1), release('other/preview', 9, { isPrerelease: true })] : [release('owncast/owncast', 5)],
        pageInfo: { hasNextPage: firstPage, endCursor: firstPage ? 'next-page' : null }
      }
    } } })
  })
  const { workingOn, releases } = await getGitHubProjects('test-token')
  assert.deepEqual(workingOn.map((item) => item.nameWithOwner), ['owncast/owncast', 'other/older'])
  assert.deepEqual(releases.map((item) => item.url), [
    'https://github.com/owncast/owncast/releases/tag/v1.0.0',
    'https://github.com/other/older/releases/tag/v1.0.0'
  ])
  assert.deepEqual(requests.map(({ after }) => after), [null, 'next-page'])
})

test('missing credentials and an unavailable API leave both lists empty', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }))
  assert.deepEqual(await getGitHubProjects(''), { workingOn: [], releases: [] })
  assert.equal(fetch.mock.callCount(), 0)
  assert.deepEqual(await getGitHubProjects('test-token'), { workingOn: [], releases: [] })
})
