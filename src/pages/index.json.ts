import { entries, entryPath } from '../content'

export const GET = () => Response.json(entries.map((entry) => ({
  path: entryPath(entry), title: entry.data.title, description: entry.data.description ?? ''
})))
