import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { albumQueue } from '../deezer-browser'
import { placeholder } from '../placeholder'
import { PLAY_EVENT, STATE_EVENT, playback, type Track } from '../soundcloud'

interface Release { title: string; artist: string; year?: number; cover?: string; thumb?: string; url: string }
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
  const shelf = useRef<HTMLDivElement>(null)
  const focused = useRef<HTMLDivElement | null>(null)
  // Focus follows the front record, both in the stack and on the shelf, so the arrow keys keep working.
  useEffect(() => {
    focused.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus()
    const picked = shelf.current?.querySelector<HTMLElement>('[aria-current="true"]')
    if (picked) shelf.current!.scrollLeft = picked.offsetLeft - shelf.current!.clientWidth / 2
  }, [index])

  const front = records[index]

  // The front record's clips, looked up once it has stayed in front for a moment.
  const [tracks, setTracks] = useState<Track[]>([])
  useEffect(() => {
    setTracks([])
    if (!front) return
    let flipped = false
    const timer = setTimeout(async () => {
      const found = await albumQueue(front.artist, front.title, front.thumb)
      if (!flipped) setTracks(found)
    }, 300)
    return () => {
      flipped = true
      clearTimeout(timer)
    }
  }, [front])

  const [playingUrl, setPlayingUrl] = useState('')
  useEffect(() => {
    const read = () => setPlayingUrl(playback.playing ? playback.url : '')
    read()
    document.addEventListener(STATE_EVENT, read)
    return () => document.removeEventListener(STATE_EVENT, read)
  }, [])

  if (!front) return null

  const playing = tracks.some(({ url }) => url === playingUrl)
  const play = () => {
    // Pauses or resumes the record if one of its tracks is on, and otherwise starts from the top.
    const track = tracks.find(({ url }) => url === playback.url) ?? tracks[0]
    document.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: { track, queue: tracks } }))
  }

  const go = (to: number) => {
    focused.current = [stage.current, shelf.current].find((part) => part?.contains(document.activeElement)) ?? null
    setIndex(Math.max(0, Math.min(records.length - 1, to)))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(index + 1)
    else if (event.key === 'ArrowLeft') go(index - 1)
    else return
    event.preventDefault()
  }

  return (
    <div role="group" aria-label={label} onKeyDown={onKeyDown}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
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
                  ? <img data-fallback src={record.cover} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
                  : <span className="block p-4 text-left text-lg font-medium">{record.title}</span>}
              </button>
            )
          })}
          {tracks.length > 0 && (
            <button
              type="button"
              data-playing={playing || undefined}
              aria-label={`${playing ? 'Pause' : 'Play'} previews from ${front.title}`}
              onClick={play}
              className="absolute bottom-0 right-0 size-12 rounded-md focus-visible:outline-2"
              style={{ zIndex: depth + 1 }}
            >
              <span className="play-icon" aria-hidden="true" />
            </button>
          )}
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

      {/* Every record at once; on phones, two rows that swipe sideways. */}
      <div ref={shelf} className="relative mt-6 grid gap-1.5 p-0.5 max-sm:grid-flow-col max-sm:grid-rows-2 max-sm:auto-cols-[2.75rem] max-sm:overflow-x-auto sm:grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))]">
        {records.map((record, position) => (
          <button
            key={record.url}
            type="button"
            tabIndex={position === index ? 0 : -1}
            aria-current={position === index}
            aria-label={`${record.title} by ${record.artist}`}
            title={`${record.artist}: ${record.title}`}
            onClick={() => go(position)}
            className="aspect-square overflow-hidden rounded-sm bg-muted hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={position === index ? { boxShadow: '0 0 0 2px hsl(var(--primary))' } : undefined}
          >
            <img data-fallback src={record.thumb ?? placeholder} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}
