// Shared between the track lists and the site-wide player so both use one SoundCloud API load
// and one playback state.

export interface Sound { artwork_url?: string | null; description?: string | null }

export interface Widget {
  bind(event: string, callback: (event: { currentPosition: number }) => void): void
  load(url: string, options: Record<string, unknown>): void
  getDuration(callback: (duration: number) => void): void
  getCurrentSound(callback: (sound: Sound | null) => void): void
  toggle(): void
  pause(): void
  seekTo(position: number): void
}

export type WidgetFactory = ((frame: HTMLIFrameElement) => Widget) & {
  Events: Record<'READY' | 'PLAY' | 'PAUSE' | 'FINISH' | 'PLAY_PROGRESS' | 'ERROR', string>
}

export interface Track {
  /** Identifies the track, and is its SoundCloud address unless there is a clip. */
  url: string
  title: string
  artwork?: string
  /** An audio file to play instead of SoundCloud, or how to find its address when it is time to play. */
  clip?: string | (() => Promise<string | undefined>)
  /** What the track is playing from, such as a record or "Recently played". */
  list?: string
  /** The page the player's title links to; the Music page unless given. */
  page?: string
}

/** What the site player is doing now; track lists read it to mark the playing row. */
export const playback = { url: '', playing: false }

export const PLAY_EVENT = 'site-player:play'
export const STATE_EVENT = 'site-player:state'

export const embedUrl = (url: string, autoPlay: boolean) =>
  `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=${autoPlay}`

let api: Promise<WidgetFactory> | undefined

export function soundCloud() {
  return api ??= new Promise<WidgetFactory>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://w.soundcloud.com/player/api.js'
    script.addEventListener('load', () => {
      const factory = (window as Window & { SC?: { Widget: WidgetFactory } }).SC?.Widget
      if (factory) resolve(factory)
      else reject(new Error('SoundCloud player API did not load'))
    })
    script.addEventListener('error', () => reject(new Error('SoundCloud player API did not load')))
    document.head.append(script)
  })
}

/** The heading a track is listed under, for the player to show: the last one before it on the page. */
export function headingAbove(element: Element) {
  const above = [...document.querySelectorAll('main h1, main h2, main h3')].filter((heading) =>
    heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
  return above.at(-1)?.textContent?.trim()
}
