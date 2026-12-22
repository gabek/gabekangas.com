import { topicSlug } from '../content'

interface Props { tags: string[] }

export default function EntryTags({ tags }: Props) {
  if (tags.length === 0) return null

  return (
    <ul className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="Tags">
      {tags.map((tag, index) => (
        <li key={`${tag}-${index}`}>
          <a className="underline underline-offset-4" href={`/tags/${encodeURIComponent(topicSlug(tag))}/`}>{tag}</a>
        </li>
      ))}
    </ul>
  )
}
