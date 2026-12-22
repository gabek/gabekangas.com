import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { render } from 'astro:content'
import { blog, entryPath, isListed, type Archive, type Entry } from './content'
import config from './site.config'

function item(entry: Entry) {
  return {
    title: entry.data.title,
    link: entryPath(entry),
    pubDate: entry.data.date,
    description: entry.data.description ?? undefined,
    categories: entry.data.categories ?? undefined
  }
}

export function archiveFeed(archive: Archive, site: URL) {
  const title = `${archive.title} on ${config.title}`
  return rss({
    title,
    description: `Recent content in ${title}`,
    site,
    items: archive.topics?.map(({ title, path }) => ({ title, link: path })) ?? archive.entries.filter(isListed).map(item)
  })
}

export async function homeFeed({ site }: APIContext) {
  const container = await AstroContainer.create()
  const items = []
  for (const entry of blog.entries.slice(0, 9)) {
    const { Content } = await render(entry)
    const description = await container.renderToString(Content)
    items.push({ ...item(entry), description })
  }
  return rss({
    title: config.title,
    description: 'Blog posts from Gabe',
    site: site!,
    items: [{ title: 'Blogs', link: blog.path, pubDate: blog.entries[0]?.data.date }, ...items]
  })
}
