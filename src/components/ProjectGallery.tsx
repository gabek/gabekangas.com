import { entryPath, type Entry } from '../content'

interface Props { entries: Entry[] }

export default function ProjectGallery({ entries }: Props) {
  const featured = entries.filter(({ data }) => data.featured !== undefined)
  const other = entries.filter(({ data }) => data.featured === undefined)

  return (
    <>
      {featured.length > 0 && (
        <section aria-labelledby="featured-projects" className="mb-12">
          <h2 id="featured-projects" className="mb-4 text-xl font-medium">Featured projects</h2>
          <ul className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
            {featured.map((entry) => (
              <li key={entry.id} className="min-w-0 bg-background">
                <a href={entryPath(entry)} className="block h-full px-5 py-6 hover:bg-muted">
                  {entry.data.cardthumbimage && (
                    <img src={entry.data.cardthumbimage} alt="" width="64" height="64" className="size-16 rounded-md object-contain" />
                  )}
                  <h3 className="mt-4 text-xl font-medium underline underline-offset-4">{entry.data.title}</h3>
                  <p className="mt-2 text-muted-foreground">{entry.data.description}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {other.length > 0 && (
        <section aria-labelledby="more-projects" className="mb-12">
          <h2 id="more-projects" className="mb-5 text-xl font-medium">Retired projects</h2>
          <ul className="grid gap-x-7 gap-y-8 sm:grid-cols-2">
            {other.map((entry) => (
              <li key={entry.id} className={`min-w-0 ${!entry.data.cardthumbimage ? 'sm:col-span-2 border-t border-border pt-5' : ''}`}>
                <a href={entryPath(entry)} className="block">
                  {entry.data.cardthumbimage && (
                    <img src={entry.data.cardthumbimage} alt="" loading="lazy" decoding="async" className="project-preview block aspect-video w-full rounded-md bg-muted object-contain" />
                  )}
                  <h3 className={`text-lg font-medium underline underline-offset-4 ${entry.data.cardthumbimage ? 'mt-3' : ''}`}>
                    {entry.data.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">{entry.data.description}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
