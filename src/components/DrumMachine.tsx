import { useEffect, useRef, useState } from 'react'

const steps = 16
const voices = ['Kick', 'Clap', 'Snare', 'Hat'] as const
// Steps hit by each voice, in the order above. The first preset is loaded to start with.
const presets = [
  { name: 'House', tempo: 124, hits: [[0, 4, 8, 12], [4, 12], [], [2, 6, 10, 14]] },
  { name: 'Techno', tempo: 134, hits: [[0, 4, 8, 12], [14], [], [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15]] },
  { name: 'Rock', tempo: 112, hits: [[0, 6, 8], [], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14]] }
]
const toPattern = (hits: number[][]) => hits.map((row) => Array.from({ length: steps }, (_, step) => row.includes(step)))

interface Kit { context: AudioContext; out: GainNode; noise: AudioBuffer }

function createKit(): Kit {
  const context = new AudioContext()
  const out = context.createGain()
  out.gain.value = 0.7
  out.connect(context.destination)
  const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  return { context, out, noise }
}

/** Every sound is synthesised: a pitched sine for the kick, filtered noise for the rest. */
function hit({ context, out, noise }: Kit, voice: number, time: number) {
  const gain = context.createGain()
  gain.connect(out)
  if (voice === 0) {
    const tone = context.createOscillator()
    tone.frequency.setValueAtTime(150, time)
    tone.frequency.exponentialRampToValueAtTime(45, time + 0.12)
    gain.gain.setValueAtTime(1, time)
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35)
    tone.connect(gain)
    tone.start(time)
    tone.stop(time + 0.36)
    return
  }
  // Clap, snare, hat: band, decay and level of the noise burst.
  const [type, frequency, decay, level] = ([
    ['bandpass', 1200, 0.16, 0.9], ['highpass', 1800, 0.2, 0.7], ['highpass', 8000, 0.05, 0.35]
  ] as const)[voice - 1]
  const source = context.createBufferSource()
  source.buffer = noise
  const filter = context.createBiquadFilter()
  filter.type = type
  filter.frequency.value = frequency
  gain.gain.setValueAtTime(level, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + decay)
  source.connect(filter)
  filter.connect(gain)
  source.start(time)
  source.stop(time + decay + 0.01)
}

export default function DrumMachine() {
  const [pattern, setPattern] = useState(() => toPattern(presets[0].hits))
  const [tempo, setTempo] = useState(presets[0].tempo)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(-1)
  const kit = useRef<Kit | undefined>(undefined)
  // The scheduler reads these between renders.
  const live = useRef({ pattern, tempo })
  live.current = { pattern, tempo }

  const ready = () => {
    kit.current ??= createKit()
    void kit.current.context.resume()
    return kit.current
  }

  useEffect(() => {
    if (!playing) return
    const drums = ready()
    let step = 0
    let next = drums.context.currentTime + 0.05
    // Notes are queued slightly ahead on the audio clock, so timing does not depend on this timer.
    const timer = setInterval(() => {
      while (next < drums.context.currentTime + 0.1) {
        live.current.pattern.forEach((row, voice) => { if (row[step]) hit(drums, voice, next) })
        const shown = step
        setTimeout(() => setCurrent(shown), Math.max(0, (next - drums.context.currentTime) * 1000))
        next += 60 / live.current.tempo / 4
        step = (step + 1) % steps
      }
    }, 25)
    return () => {
      clearInterval(timer)
      setCurrent(-1)
    }
  }, [playing])

  // Leaving the page silences it.
  useEffect(() => () => void kit.current?.context.close(), [])

  const toggle = (voice: number, step: number) => {
    if (!pattern[voice][step] && !playing) {
      const drums = ready()
      hit(drums, voice, drums.context.currentTime)
    }
    setPattern(pattern.map((row, v) => v === voice ? row.map((on, s) => s === step ? !on : on) : row))
  }

  const control = 'rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted'
  return (
    <section aria-labelledby="drum-machine" className="border-t pt-7 pb-10">
      <h2 id="drum-machine" className="mb-4 text-xl font-medium">Drum machine</h2>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" className={control} aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? 'Stop' : 'Play'}</button>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="range" min="80" max="160" value={tempo} onChange={(event) => setTempo(event.target.valueAsNumber)} style={{ accentColor: 'hsl(var(--primary))' }} />
          <span className="tabular-nums">{tempo} BPM</span>
        </label>
        <button type="button" className={control} onClick={() => setPattern(voices.map(() => Array<boolean>(steps).fill(false)))}>Clear</button>
        <div role="group" aria-label="Presets" className="flex flex-wrap gap-2 sm:ml-auto">
          {presets.map((preset) => (
            <button
              key={preset.name}
              type="button"
              className={control}
              onClick={() => {
                setPattern(toPattern(preset.hits))
                setTempo(preset.tempo)
              }}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-1.5">
        {voices.map((name, voice) => (
          <div key={name} className="grid items-center gap-1" style={{ gridTemplateColumns: `3rem repeat(${steps}, minmax(0, 1fr))` }}>
            <span className="text-sm text-muted-foreground">{name}</span>
            {pattern[voice].map((on, step) => (
              <button
                key={step}
                type="button"
                aria-pressed={on}
                aria-label={`${name}, step ${step + 1}`}
                onClick={() => toggle(voice, step)}
                className="aspect-square rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1"
                style={{
                  // Alternate shading marks the four beats of the bar.
                  background: on ? 'hsl(var(--primary))' : `hsl(var(--muted-foreground) / ${step % 8 < 4 ? 0.28 : 0.14})`,
                  boxShadow: step === current ? '0 0 0 2px hsl(var(--foreground))' : undefined
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
