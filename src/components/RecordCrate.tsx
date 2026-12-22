import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

interface Release { title: string; artist: string; year?: number; cover?: string; url: string }
interface Props { label: string; records: Release[] }

// Sleeves visible behind the front one.
const depth = 5
const ease = 'transform 320ms ease, opacity 320ms ease, filter 320ms ease'

/** Where a sleeve sits: 0 is the front, higher is further back, -1 has been flicked forward out of view. */
function sleeveStyle(offset: number): CSSProperties {
  const flicked = offset < 0
  return {
    transform: flicked
      ? 'translateY(45%) rotateX(-80deg)'
      : `translateY(${-offset * 8}%) scale(${1 - offset * 0.05})`,
    opacity: flicked || offset >= depth ? 0 : 1,
    filter: `brightness(${Math.max(0.35, 1 - offset * 0.14)})`,
    zIndex: depth - offset,
    pointerEvents: flicked || offset >= depth ? 'none' : 'auto',
    transformOrigin: 'bottom center',
    transition: ease
  }
}

export default function RecordCrate({ label, records }: Props) {
  const [index, setIndex] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const keepFocus = useRef(false)
  // Flicked sleeves leave the page, so focus follows the new front one and the arrow keys keep working.
  useEffect(() => {
    if (keepFocus.current) stage.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus()
  }, [index])

  const front = records[index]
  if (!front) return null

  const go = (to: number) => {
    keepFocus.current = !!stage.current?.contains(document.activeElement)
    setIndex(Math.max(0, Math.min(records.length - 1, to)))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(index + 1)
    else if (event.key === 'ArrowLeft') go(index - 1)
    else return
    event.preventDefault()
  }

  return (
    <div role="group" aria-label={label} onKeyDown={onKeyDown} className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-10">
      <div ref={stage} className="relative shrink-0 motion-reduce:[&_button]:transition-none!" style={{ width: 'min(17rem, 72vw)', aspectRatio: '1', marginTop: '5.5rem', perspective: '900px' }}>
        {records.map((record, position) => {
          const offset = position - index
          if (offset < -1 || offset > depth) return null
          return (
            <button
              key={record.url}
              type="button"
              tabIndex={offset === 0 ? 0 : -1}
              aria-hidden={offset !== 0}
              aria-label={`${record.title} by ${record.artist}. Flip to the next record`}
              onClick={() => go(offset === 0 ? index + 1 : position)}
              className="absolute inset-0 overflow-hidden rounded-md border border-border bg-muted shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2"
              style={sleeveStyle(offset)}
            >
              {record.cover
                ? <img src={record.cover} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
                : <span className="block p-4 text-left text-lg font-medium">{record.title}</span>}
            </button>
          )
        })}
      </div>

      <div className="min-w-0">
        <p aria-live="polite">
          <a href={front.url} className="text-lg font-medium underline underline-offset-4">{front.title}</a>
          <span className="block text-muted-foreground">{front.artist}{front.year ? ` · ${front.year}` : ''}</span>
        </p>
        <div className="mt-4 flex items-center gap-3">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-40">Back</button>
          <button type="button" onClick={() => go(index + 1)} disabled={index === records.length - 1} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-40">Next</button>
          <span className="text-sm text-muted-foreground tabular-nums">{index + 1} of {records.length}</span>
        </div>
      </div>
    </div>
  )
}
