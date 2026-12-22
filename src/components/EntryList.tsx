import { entryPath, type Entry } from '../content'

interface Props { entries: Entry[] }

const dateFormat = new Intl.DateTimeFormat('en-US', {
  day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC'
})

export default function EntryList({ entries }: Props) {
  return (
    <ul className="divide-y divide-border">
      {entries.map((entry) => (
        <li key={entry.id} className="py-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {entry.data.date && (
            <time className="text-sm text-muted-foreground w-28" dateTime={entry.data.date.toISOString()}>
              {dateFormat.format(entry.data.date)}
            </time>
          )}
          <a className="hover:underline underline-offset-4" href={entryPath(entry)}>{entry.data.title}</a>
        </li>
      ))}
    </ul>
  )
}
