import type { APIRoute } from 'astro'
import { blog, entries, entryPath, isListed, projectStatus, sectionOf } from '../content'
import { profileLinks } from '../site.config'

// A plain summary of the site for AI agents: https://llmstxt.org
export const GET: APIRoute = ({ site }) => {
  const about = entries.find((entry) => entryPath(entry) === '/about/')!
  const link = (title: string, path: string, note?: string | null) =>
    `- [${title}](${new URL(path, site)})${note ? `: ${note.replace(/\s+/g, ' ').trim()}` : ''}`
  const projects = (status: string) => entries
    .filter((entry) => sectionOf(entry) === 'project' && projectStatus(entry) === status)
    .sort((a, b) => (b.data.featured ?? 0) - (a.data.featured ?? 0))
    .map((entry) => link(entry.data.title, entryPath(entry), entry.data.description))

  return new Response(`# Gabe Kangas

> ${about.data.description}

## About

${[
  link('About Gabe', '/about/', 'His background and career history'),
  link('Appearances', '/appearances/', 'Interviews, podcasts and talks'),
  link('Lately', '/lately/', 'Music he has been playing, live shows he has been to, and his record collection'),
  link('Music', '/music/', 'Tracks he has made')
].join('\n')}

## Current projects

${projects('active').join('\n')}

## Past projects

${projects('retired').join('\n')}

## Profiles and contact

${profileLinks.map(({ name, url, handle }) => `- [${name}](${url}): ${handle}`).join('\n')}

## Blog posts

${blog.entries.filter(isListed).map((entry) =>
  link(entry.data.title, entryPath(entry), [entry.data.date!.getUTCFullYear(), entry.data.description].filter(Boolean).join('. '))).join('\n')}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
