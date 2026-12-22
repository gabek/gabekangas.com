import { entryPath, projectStatus, type Entry } from '../content'

interface Props { entries: Entry[] }

export default function ProjectGallery({ entries }: Props) {
  const featured = entries.filter((entry) => projectStatus(entry) === 'active')
  const other = entries.filter((entry) => projectStatus(entry) === 'retired')

  return (
    <>
      {featured.length > 0 && (
        <section aria-labelledby="featured-projects" className="mb-12">
          <h2 id="featured-projects" className="mb-4 text-xl font-medium">Active projects</h2>
          {/* Six tracks, three cards per row. When the count doesn't divide by three, the first (most
              important) cards go two per row so the wider cells are theirs and no cell is left empty. */}
          <ul className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-6">
            {featured.map((entry, index) => {
              const wideCards = [0, 4, 2][featured.length % 3]
              const span = index < wideCards ? 'md:col-span-3' : 'md:col-span-2'
              return (
              <li key={entry.id} className={`min-w-0 bg-background ${span}`}>
                <a href={entryPath(entry)} className="block h-full px-5 py-6 hover:bg-muted">
                  {entry.data.cardthumbimage && (
                    <img src={entry.data.cardthumbimage} alt="" width="64" height="64" className="size-16 rounded-md object-contain" />
                  )}
                  <h3 className="mt-4 text-xl font-medium underline underline-offset-4">{entry.data.title}</h3>
                  {entry.data.years && <p className="mt-1 text-sm text-muted-foreground">{entry.data.years}</p>}
                  <p className="mt-2 text-muted-foreground">{entry.data.description}</p>
                </a>
              </li>
              )
            })}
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
                  {entry.data.years && <p className="text-sm text-muted-foreground">{entry.data.years}</p>}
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
