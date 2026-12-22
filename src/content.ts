import { getCollection, type CollectionEntry } from 'astro:content'
import config from './site.config'

export type Entry = CollectionEntry<'entries'>

const sections = {
  blog: 'Blog', project: 'Projects', mixes: 'Mixes', junk: 'Junk',
  pages: 'Pages', attachments: 'Attachments', tags: 'Tags', categories: 'Categories', authors: 'Authors'
}

export const pageSize = config.content.blogPageSize ?? 10

export const entries = (await getCollection('entries', ({ data }) => !data.draft &&
  (!data.date || data.date.getTime() <= Date.now())))
  .sort((a, b) => (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0) || a.id.localeCompare(b.id))

export const sectionOf = (entry: Entry) => entry.id.split('/').slice(0, -1)[0]

/** Blog posts from before this year stay online, but search engines are asked not to list them. */
const firstListedYear = 2015

/** Sections that are only kept online for old links. */
const unlistedSections = ['attachments', 'junk', 'mixes']

/** Whether search engines should list an entry. */
export function isListed(entry: Entry) {
  const section = sectionOf(entry)
  if (entry.data.unlisted || unlistedSections.includes(section)) return false
  return section !== 'blog' || entry.data.date!.getUTCFullYear() >= firstListedYear
}

export const topicSlug = (title: string) => title.trim().toLowerCase().replace(/\s+/g, '-')

export function entryPath({ id, data }: Entry) {
  if (data.permalink) return data.permalink
  const name = id.split('/').map(encodeURIComponent).join('/')
  if (name.startsWith('blog/')) {
    if (!data.date) throw new Error(`Blog post requires a date: ${id}`)
    return `/blog/${data.date.toISOString().slice(0, 7).replace('-', '/')}/${name.slice(5)}/`
  }
  return `/${name}/`
}

/** Projects are active when featured unless their frontmatter says otherwise. */
export const projectStatus = ({ data }: Entry) => data.projectStatus ?? (data.featured !== undefined ? 'active' : 'retired')

/** Plain-text summary for link previews: the entry's description, else the start of its body. */
export function entrySummary({ data, body }: Entry) {
  if (data.description) return data.description
  const text = (body ?? '')
    .replace(/```[\s\S]*?```|<[^>]+>|!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\\(.)/g, '$1')
    .replace(/[#>*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return undefined
  return text.length <= 160 ? text : `${text.slice(0, 160).replace(/\s+\S*$/, '')}…`
}

/** Image for link previews: a project's video poster, else the first image in the body. */
export function entryImage({ data, body }: Entry) {
  for (const item of data.projectMedia ?? []) {
    if (item.kind === 'video' && item.poster) return item.poster
  }
  const image = body?.match(/!\[[^\]]*\]\((\/[^)\s]+|https:\/\/[^)\s]+)/)?.[1] ??
    body?.match(/<img[^>]+src=["'](\/[^"']+|https:\/\/[^"']+)["']/)?.[1]
  // Some preview crawlers (LinkedIn among them) don't render WebP or GIF; those pages get the site card.
  return image && !/\.(webp|gif)$/i.test(image) ? image : undefined
}

export type Archive = {
  path: string
  title: string
  entries: Entry[]
  topics?: Archive[]
}

export const archives: Archive[] = Object.entries(sections).map(([key, title]) => ({
  path: `/${key}/`, title, entries: entries.filter((entry) => sectionOf(entry) === key)
}))

for (const key of ['tags', 'categories'] as const) {
  const parent = archives.find(({ path }) => path === `/${key}/`)!
  const topics = new Map<string, Archive>()
  for (const entry of entries) {
    for (const label of entry.data[key] ?? []) {
      const slug = topicSlug(label)
      if (!slug) continue
      let topic = topics.get(slug)
      if (!topic) {
        topic = { path: `/${key}/${encodeURIComponent(slug)}/`, title: label, entries: [] }
        topics.set(slug, topic)
      }
      if (topic.entries.at(-1) !== entry) topic.entries.push(entry)
    }
  }
  parent.topics = [...topics.values()].sort((a, b) => a.title.localeCompare(b.title))
  archives.push(...parent.topics)
}

export const blog = archives[0]

/** Archives worth listing in search engines; the others only repeat what these link to. */
export const listedArchives = archives.filter(({ path }) => ['/blog/', '/project/'].includes(path))
export const routeParam = (path: string) => decodeURIComponent(path.slice(1, -1))
export const archivePath = (archive: Archive, page: number) =>
  page === 1 ? archive.path : `${archive.path}page/${page}/`
