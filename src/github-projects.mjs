import { z } from 'astro/zod'

const repo = z.object({
  nameWithOwner: z.string(),
  url: z.string().startsWith('https://github.com/'),
  description: z.string().nullable(),
  isPrivate: z.boolean()
})
const release = z.object({
  tagName: z.string(),
  url: z.string().startsWith('https://github.com/'),
  publishedAt: z.iso.datetime().nullable(),
  isDraft: z.boolean(),
  isPrerelease: z.boolean()
})
const userSchema = z.object({
  contributionsCollection: z.object({
    commitContributionsByRepository: z.array(z.object({
      repository: repo,
      contributions: z.object({ nodes: z.array(z.object({ occurredAt: z.iso.datetime() })).nullable() })
    }))
  }).optional(),
  repositoriesContributedTo: z.object({
    nodes: z.array(repo.extend({ latestRelease: release.nullable() }).nullable()),
    pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() })
  })
})

const query = `
  query($after: String, $includeContributions: Boolean!) {
    user(login: "gabek") {
      contributionsCollection @include(if: $includeContributions) {
        commitContributionsByRepository(maxRepositories: 100) {
          repository { ...PublicRepo }
          contributions(first: 1) { nodes { occurredAt } }
        }
      }
      repositoriesContributedTo(first: 100, after: $after, includeUserRepositories: true, contributionTypes: [COMMIT], privacy: PUBLIC) {
        nodes {
          ...PublicRepo
          latestRelease { tagName url publishedAt isDraft isPrerelease }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
  fragment PublicRepo on Repository { nameWithOwner url description isPrivate }
`

/** @param {z.infer<typeof repo>} repository */
const isListed = (repository) => !repository.isPrivate && repository.nameWithOwner.toLowerCase() !== 'gabek/gabek'

/** @param {{date: string}} a @param {{date: string}} b */
const newestFirst = (a, b) => Date.parse(b.date) - Date.parse(a.date)

export async function getGitHubProjects(token = process.env.GITHUB_TOKEN) {
  const workingOn = []
  const releases = []
  if (!token) return { workingOn, releases }

  const signal = AbortSignal.timeout(8000)
  /** @type {string | null} */
  let after = null
  try {
    do {
      const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { after, includeContributions: after === null } }),
        signal
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const result = await response.json()
      const user = userSchema.parse(result.data?.user)
      for (const { repository, contributions } of user.contributionsCollection?.commitContributionsByRepository ?? []) {
        const date = contributions.nodes?.[0]?.occurredAt
        if (date && isListed(repository)) workingOn.push({ ...repository, date })
      }

      const { nodes, pageInfo } = user.repositoriesContributedTo
      for (const repository of nodes) {
        const latest = repository?.latestRelease
        if (!repository || !isListed(repository) || !latest?.publishedAt || latest.isDraft || latest.isPrerelease) continue
        releases.push({ nameWithOwner: repository.nameWithOwner, url: latest.url, tag: latest.tagName, date: latest.publishedAt })
      }
      after = pageInfo.hasNextPage && pageInfo.endCursor !== after ? pageInfo.endCursor : null
    } while (after)
  } catch {
    console.warn('Could not fetch all GitHub project data.')
  }
  return {
    workingOn: workingOn.sort(newestFirst).slice(0, 5),
    releases: releases.sort(newestFirst).slice(0, 5)
  }
}
