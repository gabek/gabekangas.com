import { entries, entryPath, isListed } from '../content'

export const GET = () => Response.json(entries.filter(isListed).map((entry) => ({
  path: entryPath(entry), title: entry.data.title, description: entry.data.description ?? ''
})))
