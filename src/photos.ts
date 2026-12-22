import type { ImageMetadata } from 'astro'

// Every image in src/photos is in the home page's slideshow and takes turns in its tiles. The ones listed here
// are what each tile starts with. The rest are described by their file names, so name them like a caption.
const tiles: Record<string, string> = {
  'gabe-portrait.webp': 'Gabe smiling in glasses and a black shirt',
  'gabe-kitchen.webp': 'Gabe in a black cap and leather jacket, whisking a bowl of drink mix in his kitchen while reading a paperback',
  'gabe-drums.webp': 'Gabe playing a red drum kit in front of a wall of vintage record sleeves',
  'gabe-next.webp': 'Gabe standing beside a poster for the October 12th, 1988 NeXT Computer launch',
  'gabe-dj.webp': 'Gabe DJing in a red-lit booth, reaching for a Pioneer DJ player beside a Korg sampler'
}

// Photos too tall for any tile that may be cropped to fit one anyway, and which part to keep: 0% is the top,
// 100% the bottom. The slideshow still shows all of them.
const aims: Record<string, string> = {
  'Gabe playing an Oberheim synthesizer.webp': '100%',
  'Gabe in a top hat and cape with tinted glasses.webp': '5%',
  'Gabe in a top hat sitting in an ornate armchair.webp': '20%'
}

const files = Object.entries(import.meta.glob<{ default: ImageMetadata }>(
  './photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}', { eager: true }
)).map(([path, { default: image }]) => ({ file: path.split('/').pop()!, image }))

export interface Photo { file: string; image: ImageMetadata; alt: string; aim?: string }

export const photos: Photo[] = [
  ...Object.entries(tiles).map(([file, alt]) => {
    const found = files.find((each) => each.file === file)
    if (!found) throw new Error(`src/photos/${file} is missing`)
    return { ...found, alt }
  }),
  ...files.filter(({ file }) => !(file in tiles))
    .map(({ file, image }) => ({ file, image, alt: file.replace(/\.\w+$/, ''), aim: aims[file] }))
]
